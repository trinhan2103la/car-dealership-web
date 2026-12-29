import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/api/client';
import { AnalyticsPage } from './AnalyticsPage';
import { previousRange } from './delta';
import { addDays, presetRange, todayVn } from './dates';
import { dashboardPath } from './useDashboard';
import { MAX_RANGE_DAYS, validateRange } from './validate-range';
import type { Dashboard } from './types';

vi.mock('@/lib/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/client')>('@/lib/api/client');
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } };
});

// Radix Popper (tooltip) can ResizeObserver; jsdom khong co.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as never;
});

const TODAY = '2026-12-30';
const DASH: Dashboard = {
  from: '2026-12-01',
  to: TODAY,
  granularity: 'Day',
  totals: {
    visits: 1200,
    uniqueVisitors: { value: 800, available: true },
    pageViews: 5400,
    carDetailViews: 900,
    leads: { consultation: 5, testDrive: 3, showroomContact: 2, total: 10 },
    testDrives: { registered: 1, confirmed: 2, completed: 3, cancelled: 4 },
  },
  conversionRate: { value: 0.83, label: null },
  series: [],
  topCarModels: [],
};

const getMock = vi.mocked(api.get);

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AnalyticsPage />
    </QueryClientProvider>,
  );
}

/** Cac lan goi dashboard cua bo loc dang ap dung. Lan goi khoang KY TRUOC (de tinh chenh lech) bi loai ra. */
const dashboardCalls = () => {
  const all = getMock.mock.calls.map((c) => c[0] as string).filter((p) => p.startsWith('/api/admin/analytics/dashboard'));
  const main: string[] = [];
  let lastMain: URLSearchParams | undefined;
  for (const path of all) {
    const q = new URLSearchParams(path.split('?')[1] ?? '');
    const prev = lastMain && previousRange(lastMain.get('from') ?? '', lastMain.get('to') ?? '');
    const isPrev = !!prev && q.get('from') === prev.from && q.get('to') === prev.to;
    if (isPrev) continue;
    main.push(path);
    lastMain = q;
  }
  return main;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-30T05:00:00Z'));
  getMock.mockReset();
  getMock.mockImplementation(async (path: string) => {
    if (path.startsWith('/api/admin/analytics/dashboard')) return DASH as never;
    return { totalCount: 0, items: [] } as never;
  });
});
afterEach(() => vi.useRealTimers());

describe('validateRange', () => {
  it('chap nhan khoang hop le, gom ca khoang 1 ngay va dung 366 ngay', () => {
    expect(validateRange({ start: TODAY, end: TODAY, today: TODAY }).valid).toBe(true);
    expect(validateRange({ start: addDays(TODAY, -(MAX_RANGE_DAYS - 1)), end: TODAY, today: TODAY }).valid).toBe(true);
  });
  it('tu choi 367 ngay, start > end, end > hom nay, dinh dang sai va ngay khong ton tai', () => {
    expect(validateRange({ start: addDays(TODAY, -MAX_RANGE_DAYS), end: TODAY, today: TODAY })).toMatchObject({ valid: false, rule: 'too_long' });
    expect(validateRange({ start: '2026-12-10', end: '2026-12-09', today: TODAY })).toMatchObject({ valid: false, rule: 'start_after_end' });
    expect(validateRange({ start: '2026-12-10', end: '2026-12-31', today: TODAY })).toMatchObject({ valid: false, rule: 'end_after_today' });
    expect(validateRange({ start: '', end: TODAY, today: TODAY })).toMatchObject({ valid: false, rule: 'invalid' });
    expect(validateRange({ start: '2026-02-30', end: TODAY, today: TODAY })).toMatchObject({ valid: false, rule: 'invalid' });
  });
});

describe('dates', () => {
  it('hom nay theo gio Viet Nam: 18:00 UTC da sang ngay hom sau o GMT+7', () => {
    expect(todayVn(new Date('2026-12-30T16:59:00Z'))).toBe('2026-12-30');
    expect(todayVn(new Date('2026-12-30T17:00:00Z'))).toBe('2026-12-31');
  });
  it('preset 30 ngay gom hai bien (qua ranh gioi nam)', () => {
    expect(presetRange(30, '2027-01-10')).toEqual({ from: '2026-12-12', to: '2027-01-10' });
    expect(presetRange(7, TODAY)).toEqual({ from: '2026-12-24', to: TODAY });
  });
});

/** Mở bộ chọn khoảng ngày. */
const openRange = () => fireEvent.click(screen.getByRole('button', { name: /^Khoảng thời gian:/ }));
/** Gõ ngày dd/mm/yyyy vào ô Từ/Đến của bộ chọn rồi rời ô. */
function typeDate(label: 'Từ ngày' | 'Đến ngày', dmy: string) {
  const input = screen.getByLabelText(label);
  fireEvent.change(input, { target: { value: dmy } });
  fireEvent.blur(input);
}

describe('AnalyticsPage: bo loc', () => {
  it('mac dinh 30 ngay den het hom nay, theo ngay, gui dung query', async () => {
    renderPage();
    await screen.findAllByText('1.200');
    expect(dashboardCalls()).toEqual([dashboardPath({ preset: 30, from: '2026-12-01', to: TODAY, granularity: 'Day', showroomId: '', carModelId: '' })]);
    expect(dashboardCalls()[0]).toBe('/api/admin/analytics/dashboard?from=2026-12-01&to=2026-12-30&granularity=Day');
    expect(screen.getByRole('button', { name: /^Khoảng thời gian:/ })).toHaveTextContent('01/12/2026 → 30/12/2026');
    expect(screen.queryByLabelText('Độ chi tiết')).not.toBeInTheDocument();
    openRange();
    expect(screen.getByRole('button', { name: '30 ngày qua' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('chon nhanh 7 ngay roi doi Showroom, CarModel thi goi lai voi tham so moi', async () => {
    getMock.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/admin/analytics/dashboard')) return DASH as never;
      if (path.startsWith('/api/admin/showrooms')) return { totalCount: 1, items: [{ id: 's1', name: 'Showroom Q1' }] } as never;
      if (path.startsWith('/api/admin/car-models')) return { totalCount: 1, items: [{ id: 'm1', name: 'Model A' }] } as never;
      return { totalCount: 0, items: [] } as never;
    });
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText('1.200');
    openRange();
    await user.click(screen.getByRole('button', { name: '7 ngày qua' }));
    await user.click(screen.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(dashboardCalls()).toContain('/api/admin/analytics/dashboard?from=2026-12-24&to=2026-12-30&granularity=Day'));
    await user.click(screen.getByRole('combobox', { name: 'Showroom' }));
    await user.click(await screen.findByRole('option', { name: 'Showroom Q1' }));
    await user.click(screen.getByRole('combobox', { name: 'Mẫu xe' }));
    await user.click(await screen.findByRole('option', { name: 'Model A' }));
    await waitFor(() =>
      expect(dashboardCalls().at(-1)).toBe('/api/admin/analytics/dashboard?from=2026-12-24&to=2026-12-30&granularity=Day&showroomId=s1&carModelId=m1'),
    );
  });

  it('loc rieng mot ngay: bam Hom nay, nhan hien mot ngay, gui from = to', async () => {
    renderPage();
    await screen.findAllByText('1.200');
    openRange();
    fireEvent.click(screen.getByRole('button', { name: 'Hôm nay' }));
    expect(screen.getByText('Một ngày: 30/12/2026')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(dashboardCalls().at(-1)).toBe('/api/admin/analytics/dashboard?from=2026-12-30&to=2026-12-30&granularity=Day'));
    expect(screen.getByRole('button', { name: /^Khoảng thời gian:/ })).toHaveTextContent(/^30\/12\/2026$/);
  });

  it('bam cung mot ngay hai lan tren lich la loc rieng ngay do', async () => {
    renderPage();
    await screen.findAllByText('1.200');
    openRange();
    fireEvent.click(screen.getByRole('button', { name: '15/12/2026' }));
    fireEvent.click(screen.getByRole('button', { name: '15/12/2026' }));
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(dashboardCalls().at(-1)).toBe('/api/admin/analytics/dashboard?from=2026-12-15&to=2026-12-15&granularity=Day'));
  });

  it.each([
    ['367 ngay', '29/12/2025', '30/12/2026', /tối đa 366 ngày/],
    ['start > end', '20/12/2026', '10/12/2026', /trước hoặc bằng ngày kết thúc/],
    ['end > hom nay', '20/12/2026', '31/12/2026', /không được sau hôm nay/],
  ])('khoang tuy chon sai (%s): khong gui request, giu du lieu cu, hien quy tac vi pham', async (_name, from, to, rule) => {
    renderPage();
    await screen.findAllByText('1.200');
    const before = dashboardCalls().length;
    openRange();
    typeDate('Từ ngày', from);
    typeDate('Đến ngày', to);
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(screen.getByRole('alert')).toHaveTextContent(rule);
    expect(dashboardCalls()).toHaveLength(before);
    expect(screen.getAllByText('1.200').length).toBeGreaterThan(0);
  });

  it('khoang tuy chon hop le (dung 366 ngay) duoc gui, khoang dai tu xem theo tuan', async () => {
    renderPage();
    await screen.findAllByText('1.200');
    openRange();
    typeDate('Từ ngày', '30/12/2025');
    typeDate('Đến ngày', '30/12/2026');
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(dashboardCalls().at(-1)).toBe('/api/admin/analytics/dashboard?from=2025-12-30&to=2026-12-30&granularity=Week'));
  });
});
describe('AnalyticsPage: the chi so va tooltip', () => {
  it('hien 7 the chi so voi gia tri; Conversion_Rate dung dinh dang phan tram 2 chu so', async () => {
    renderPage();
    await screen.findAllByText('1.200');
    for (const name of ['Visit', 'Unique_Visitor', 'Page_View', 'Car_Detail_View', 'Lead', 'Test_Drive', 'Conversion_Rate']) {
      expect(screen.getByTestId(`metric-${name}`)).toBeInTheDocument();
    }
    expect(within(screen.getByTestId('metric-Conversion_Rate')).getByText('0,83%')).toBeInTheDocument();
    expect(within(screen.getByTestId('metric-Test_Drive')).getByText('10')).toBeInTheDocument();
  });

  it('Tab toi bieu tuong thong tin hien tooltip ten + cong thuc, Esc dong lai', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText('1.200');
    const icon = screen.getByRole('button', { name: 'Giải thích chỉ số Tỷ lệ chuyển đổi' });
    expect(icon.tagName).toBe('BUTTON');
    for (let i = 0; i < 30 && document.activeElement !== icon; i++) await user.tab();
    expect(icon).toHaveFocus();
    const tip = await screen.findByRole('tooltip');
    expect(tip).toHaveTextContent('Tỷ lệ chuyển đổi');
    expect(tip).toHaveTextContent('Khách hàng tiềm năng ÷ Lượt truy cập × 100');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('hover cung hien tooltip', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText('1.200');
    await act(async () => {
      await user.hover(screen.getByRole('button', { name: 'Giải thích chỉ số Lượt truy cập' }));
    });
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Lượt truy cập');
  });
});
