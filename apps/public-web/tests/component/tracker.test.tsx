import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CarDetailTracker } from '@/components/analytics/CarDetailTracker';
import { Tracker } from '@/components/analytics/Tracker';
import {
  EVENTS_ENDPOINT,
  deviceFromWidth,
  referrerDomainOf,
  resetDocumentState,
  stripPath,
  type AnalyticsEventInput,
} from '@/lib/analytics/events';
import { VISITOR_COOKIE, VISITOR_COOKIE_MAX_AGE_SECONDS, getOrCreateVisitorId, isUuidV4 } from '@/lib/analytics/visitor';

const nav = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

const CAR_ID = '3a24dae8-72be-4e9d-8c25-889a08a320c7';

function clearVisitorCookie() {
  document.cookie = `${VISITOR_COOKIE}=; Max-Age=0; Path=/`;
}

function sentEvents(fetchMock: ReturnType<typeof vi.fn>): AnalyticsEventInput[] {
  return fetchMock.mock.calls.flatMap(([, init]) => (JSON.parse((init as RequestInit).body as string) as { events: AnalyticsEventInput[] }).events);
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  nav.pathname = '/';
  clearVisitorCookie();
  resetDocumentState();
  fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 202 })));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Tracker (Req 18.1, 18.4)', () => {
  it('điều hướng sang route khác gửi page_view mới, render lại cùng route thì không gửi', () => {
    const { rerender } = render(<Tracker />);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    rerender(<Tracker />);
    rerender(<Tracker />);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    nav.pathname = '/xe';
    rerender(<Tracker />);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sentEvents(fetchMock).map((e) => [e.type, e.path])).toEqual([
      ['page_view', '/'],
      ['page_view', '/xe'],
    ]);
  });

  it('StrictMode chạy effect hai lần vẫn chỉ gửi một page_view', () => {
    render(
      <StrictMode>
        <Tracker />
      </StrictMode>,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gửi tới /api/public/events cùng origin, keepalive, body chỉ có trường đã khai báo (không IP/UA)', () => {
    render(<Tracker />);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(EVENTS_ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.keepalive).toBe(true);
    const [event] = sentEvents(fetchMock);
    expect(Object.keys(event).sort()).toEqual(['clientAt', 'device', 'path', 'referrerDomain', 'type', 'visitorId']);
    expect(isUuidV4(event.visitorId)).toBe(true);
    expect(Number.isNaN(Date.parse(event.clientAt))).toBe(false);
    expect(JSON.stringify(event)).not.toMatch(/user-?agent|\bip\b/i);
  });

  it('fetch treo 6 giây: không chặn UI, request bị hủy sau 5 giây', () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      signal = init.signal as AbortSignal;
      return new Promise(() => undefined);
    });
    const { rerender } = render(<Tracker />);
    nav.pathname = '/showroom';
    rerender(<Tracker />);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(signal?.aborted).toBe(false);
    act(() => {
      vi.advanceTimersByTime(6000 - 4999);
    });
    expect(signal?.aborted).toBe(true);
  });

  it('máy chủ trả 500 hoặc mạng lỗi: không retry, không ném lỗi', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 500 })));
    const { rerender } = render(<Tracker />);
    fetchMock.mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')));
    nav.pathname = '/lien-he';
    rerender(<Tracker />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fetch ném lỗi đồng bộ cũng bị nuốt', () => {
    fetchMock.mockImplementation(() => {
      throw new Error('boom');
    });
    expect(() => render(<Tracker />)).not.toThrow();
  });
});

describe('CarDetailTracker (Req 18.2)', () => {
  it('trang chi tiết: đúng 1 page_view + 1 car_detail_view kèm ID CarModel; render lại không gửi thêm', () => {
    nav.pathname = '/xe/toyota/vios';
    const tree = (
      <>
        <Tracker />
        <CarDetailTracker carModelId={CAR_ID} />
      </>
    );
    const { rerender } = render(<StrictMode>{tree}</StrictMode>);
    rerender(<StrictMode>{tree}</StrictMode>);
    const events = sentEvents(fetchMock);
    expect(events).toHaveLength(2);
    expect(events.filter((e) => e.type === 'page_view')).toHaveLength(1);
    const detail = events.find((e) => e.type === 'car_detail_view');
    expect(detail).toMatchObject({ path: '/xe/toyota/vios', carModelId: CAR_ID });
    expect(events.find((e) => e.type === 'page_view')).not.toHaveProperty('carModelId');
  });

  it('chuyển sang xe khác (cùng component) gửi thêm một car_detail_view', () => {
    nav.pathname = '/xe/toyota/vios';
    const { rerender } = render(<CarDetailTracker carModelId={CAR_ID} />);
    nav.pathname = '/xe/honda/city';
    rerender(<CarDetailTracker carModelId="11111111-1111-4111-8111-111111111111" />);
    expect(sentEvents(fetchMock).map((e) => e.carModelId)).toEqual([CAR_ID, '11111111-1111-4111-8111-111111111111']);
  });
});

describe('cookie cdp_vid (Req 18.3)', () => {
  it('chưa có thì tạo UUID v4 và dùng lại giá trị đó', () => {
    const first = getOrCreateVisitorId();
    expect(first && isUuidV4(first)).toBe(true);
    expect(getOrCreateVisitorId()).toBe(first);
    expect(document.cookie).toContain(`${VISITOR_COOKIE}=${first}`);
  });

  it('ghi cookie 365 ngày, Path=/, SameSite=Lax', () => {
    const setter = vi.spyOn(Document.prototype, 'cookie', 'set');
    getOrCreateVisitorId();
    const written = setter.mock.calls.map(([v]) => String(v)).find((v) => v.startsWith(`${VISITOR_COOKIE}=`) && !v.includes('Max-Age=0'));
    setter.mockRestore();
    expect(written).toContain(`Max-Age=${VISITOR_COOKIE_MAX_AGE_SECONDS}`);
    expect(VISITOR_COOKIE_MAX_AGE_SECONDS).toBe(31_536_000);
    expect(written).toContain('Path=/');
    expect(written).toContain('SameSite=Lax');
  });

  it('cookie sai định dạng bị thay bằng id hợp lệ', () => {
    document.cookie = `${VISITOR_COOKIE}=not-a-uuid; Path=/`;
    const id = getOrCreateVisitorId();
    expect(id && isUuidV4(id)).toBe(true);
  });
});

describe('hàm thuần', () => {
  it('stripPath bỏ query và fragment', () => {
    expect(stripPath('/xe?brand=toyota#top')).toBe('/xe');
    expect(stripPath('/xe/toyota/vios')).toBe('/xe/toyota/vios');
    expect(stripPath('')).toBe('/');
  });

  it('referrerDomainOf rỗng khi không có, cùng site hoặc không hợp lệ', () => {
    expect(referrerDomainOf('', 'localhost')).toBe('');
    expect(referrerDomainOf('http://localhost:3001/xe', 'localhost')).toBe('');
    expect(referrerDomainOf('not a url', 'localhost')).toBe('');
    expect(referrerDomainOf('https://www.Google.com/search?q=x', 'localhost')).toBe('www.google.com');
  });

  it('deviceFromWidth: mobile < 768 <= tablet < 1024 <= desktop', () => {
    expect([360, 767, 768, 1023, 1024, 1920].map(deviceFromWidth)).toEqual(['mobile', 'mobile', 'tablet', 'tablet', 'desktop', 'desktop']);
  });

  it('referrer ngoài chỉ ở lần xem đầu của lần tải trang', () => {
    vi.spyOn(document, 'referrer', 'get').mockReturnValue('https://www.google.com/');
    const { rerender } = render(<Tracker />);
    nav.pathname = '/xe';
    rerender(<Tracker />);
    expect(sentEvents(fetchMock).map((e) => e.referrerDomain)).toEqual(['www.google.com', '']);
    vi.restoreAllMocks();
  });
});