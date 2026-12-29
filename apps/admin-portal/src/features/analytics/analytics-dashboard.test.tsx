import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { AnalyticsPage } from './AnalyticsPage';
import { DASHBOARD_TIMEOUT_MS, DashboardTimeoutError, fetchDashboard } from './useDashboard';
import type { Dashboard } from './types';

vi.mock('@/lib/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/client')>('@/lib/api/client');
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } };
});

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as never;
});

const models = Array.from({ length: 12 }, (_, i) => ({
  carModelId: `m${i + 1}`,
  name: `Xe ${i + 1}`,
  slug: `xe-${i + 1}`,
  views: 120 - i,
  containsDemoData: i === 0,
}));

const DASH: Dashboard = {
  from: '2026-12-01',
  to: '2026-12-30',
  granularity: 'Week',
  totals: {
    visits: 1200,
    uniqueVisitors: { value: 800, available: true },
    pageViews: 5400,
    carDetailViews: 900,
    leads: { consultation: 5, testDrive: 3, showroomContact: 2, total: 10 },
    testDrives: { registered: 1, confirmed: 2, completed: 3, cancelled: 4 },
  },
  conversionRate: { value: 0.83, label: null },
  series: [
    { start: '2026-12-01', end: '2026-12-06', visits: 100, uniqueVisitors: { value: 70, available: true }, pageViews: 400, carDetailViews: 60, leads: { total: 2 } },
    { start: '2026-12-07', end: '2026-12-13', visits: 150, uniqueVisitors: { value: null, available: false }, pageViews: 500, carDetailViews: 80, leads: { total: 3 } },
  ],
  topCarModels: models.slice(0, 10),
  sales: {
    revenue: { notSupported: true, label: 'Không hỗ trợ trong MVP' },
    vehiclesSold: { notSupported: true, label: 'Không hỗ trợ trong MVP' },
    salesOrders: { notSupported: true, label: 'Không hỗ trợ trong MVP' },
  },
  containsDemoData: true,
  demoData: { visits: true, topCarModels: true },
  lastUpdatedAt: '2026-12-30T04:07:00Z',
};

const getMock = vi.mocked(api.get);
const isDash = (p: string) => p.startsWith('/api/admin/analytics/dashboard');

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AnalyticsPage />
    </QueryClientProvider>,
  );
}

function mockDashboard(impl: () => Promise<Dashboard>) {
  getMock.mockImplementation(async (path: string) => {
    if (isDash(path)) return (await impl()) as never;
    return { totalCount: 0, items: [] } as never;
  });
}

beforeEach(() => {
  getMock.mockReset();
  mockDashboard(async () => DASH);
});
afterEach(() => vi.useRealTimers());

describe('AnalyticsPage: nhan va noi dung', () => {
  it('khong hien so ban hang nao (doanh thu, so xe ban, don hang khong ho tro trong MVP)', async () => {
    renderPage();
    await screen.findByTestId('metric-Visit');
    expect(screen.queryByText(/Doanh thu|Số xe bán|Sales_Order/)).not.toBeInTheDocument();
  });

  it('nhan "Du lieu demo" chi tren the va top 10 co Demo_Data, va tren bieu do khi containsDemoData', async () => {
    renderPage();
    await screen.findByTestId('metric-Visit');
    expect(within(screen.getByTestId('metric-Visit')).getByText('Dữ liệu demo')).toBeInTheDocument();
    expect(within(screen.getByTestId('metric-Page_View')).queryByText('Dữ liệu demo')).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: /Lượt truy cập/ })).getByText('Dữ liệu demo')).toBeInTheDocument();
    const top = screen.getByRole('region', { name: /Top 10/ });
    expect(within(top).getAllByText('Dữ liệu demo').length).toBeGreaterThanOrEqual(2); // tieu de + xe Demo_Data
  });

  it('khong co Demo_Data thi khong co nhan demo', async () => {
    mockDashboard(async () => ({ ...DASH, containsDemoData: false, demoData: {}, topCarModels: models.slice(1, 10).map((m) => ({ ...m, containsDemoData: false })) }));
    renderPage();
    await screen.findByTestId('metric-Visit');
    expect(screen.queryByText('Dữ liệu demo')).not.toBeInTheDocument();
  });

  it('Unique_Visitor khong tinh duoc (mat du lieu goc) hien "Khong kha dung", khong hien 0', async () => {
    mockDashboard(async () => ({ ...DASH, totals: { ...DASH.totals, uniqueVisitors: { value: null, available: false } } }));
    renderPage();
    const card = await screen.findByTestId('metric-Unique_Visitor');
    expect(card).toHaveTextContent('Không khả dụng');
    expect(card.textContent).not.toMatch(/\b0\b/);
  });

  it('thoi diem cap nhat den phut theo gio Viet Nam', async () => {
    renderPage();
    expect(await screen.findByText(/Số liệu cập nhật lần cuối: 11:07 30\/12\/2026/)).toBeInTheDocument();
  });

  it('top 10 chi hien toi da 10 mau xe, dung thu tu server tra ve', async () => {
    mockDashboard(async () => ({ ...DASH, topCarModels: models }));
    renderPage();
    const top = await screen.findByRole('region', { name: /Top 10/ });
    const items = within(top).getAllByRole('listitem');
    expect(items).toHaveLength(10);
    expect(items[0]).toHaveTextContent('Xe 1');
    expect(items[9]).toHaveTextContent('Xe 10');
  });

  it('Lead 3 loai va Test_Drive 4 trang thai', async () => {
    renderPage();
    const leads = await screen.findByRole('region', { name: 'Lead theo loại' });
    expect(leads).toHaveTextContent(/Yêu cầu tư vấn5/);
    expect(leads).toHaveTextContent(/Đăng ký lái thử3/);
    expect(leads).toHaveTextContent(/Liên hệ showroom2/);
    const td = screen.getByRole('region', { name: 'Lái thử theo trạng thái' });
    expect(td).toHaveTextContent(/Đã đăng ký1/);
    expect(td).toHaveTextContent(/Đã xác nhận2/);
    expect(td).toHaveTextContent(/Hoàn thành3/);
    expect(td).toHaveTextContent(/Đã hủy4/);
  });

  it('bieu do an voi cong nghe ho tro va co bang du lieu thay the day du theo ky', async () => {
    renderPage();
    const table = await screen.findByRole('table', { name: /thay thế biểu đồ/ });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3); // header + 2 ky
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Kỳ', 'Lượt truy cập', 'Khách truy cập', 'Lượt xem trang', 'Xem chi tiết xe', 'Khách hàng tiềm năng']);
    expect(rows[1]).toHaveTextContent('01/12/2026 - 06/12/2026');
    expect(rows[1]).toHaveTextContent('100');
    expect(rows[2]).toHaveTextContent('Không khả dụng');
    expect(table.closest('[aria-hidden="true"]')).toBeNull();
    expect(document.querySelector('[data-slot="chart"]')?.parentElement).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('AnalyticsPage: loi, thu lai, 403', () => {
  const serverError = () => new ApiError({ title: 'Lỗi máy chủ', status: 503, detail: 'Dịch vụ tạm thời không khả dụng.' });

  it('loi -> trang thai loi voi nut "Thu lai", khong co so nao; thu lai thanh cong thi hien du lieu', async () => {
    let fail = true;
    mockDashboard(async () => {
      if (fail) throw serverError();
      return DASH;
    });
    const user = userEvent.setup();
    renderPage();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Dịch vụ tạm thời không khả dụng.');
    expect(screen.queryByTestId('metric-Visit')).not.toBeInTheDocument();
    expect(screen.queryByText('1.200')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect((await screen.findAllByText('1.200')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('doi bo loc ma loi -> khong con hien gia tri cu', async () => {
    let calls = 0;
    mockDashboard(async () => {
      if (++calls > 1) throw serverError();
      return DASH;
    });
    const user = userEvent.setup();
    renderPage();
    await screen.findAllByText('1.200');
    await user.click(screen.getByRole('button', { name: /^Khoảng thời gian:/ }));
    await user.click(screen.getByRole('button', { name: '7 ngày qua' }));
    await user.click(screen.getByRole('button', { name: 'Áp dụng' }));
    await screen.findByRole('alert');
    expect(screen.queryByText('1.200')).not.toBeInTheDocument();
    expect(screen.queryByTestId('metric-Visit')).not.toBeInTheDocument();
  });

  it('qua 10 giay -> loi "phan hoi qua 10 giay" + nut thu lai, khong co so', async () => {
    mockDashboard(async () => {
      throw new DashboardTimeoutError();
    });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('quá 10 giây');
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    expect(screen.queryByTestId('metric-Visit')).not.toBeInTheDocument();
  });

  it('403 -> "khong co quyen", khong co nut thu lai, khong co so', async () => {
    mockDashboard(async () => {
      throw new ApiError({ title: 'Forbidden', status: 403 });
    });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Bạn không có quyền xem dashboard này.');
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('metric-Visit')).not.toBeInTheDocument();
  });

  it('dang tai lan dau: khong hien so hay 0', async () => {
    getMock.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(await screen.findByRole('status')).toHaveTextContent('Đang tải');
    expect(screen.queryByTestId('metric-Visit')).not.toBeInTheDocument();
    await waitFor(() => expect(getMock).toHaveBeenCalled());
  });
});

describe('fetchDashboard: han 10 giay', () => {
  it('khong phan hoi sau 10 giay thi huy request va nem DashboardTimeoutError', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    let aborted = false;
    getMock.mockImplementation(
      (_path: string, signal?: AbortSignal) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            aborted = true;
            reject(new ApiError({ title: 'network', status: 0 }));
          });
        }) as never,
    );
    const result = fetchDashboard('/api/admin/analytics/dashboard');
    const settled = result.then(() => 'ok', (e: unknown) => e);
    await vi.advanceTimersByTimeAsync(DASHBOARD_TIMEOUT_MS - 1);
    expect(aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(aborted).toBe(true);
    expect(await settled).toBeInstanceOf(DashboardTimeoutError);
  });

  it('phan hoi dung han thi tra du lieu va khong con timer', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    getMock.mockResolvedValue(DASH as never);
    await expect(fetchDashboard('/x')).resolves.toBe(DASH);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('loi khac timeout duoc nem nguyen ven', async () => {
    const err = new ApiError({ title: 'Forbidden', status: 403 });
    getMock.mockRejectedValue(err);
    await expect(fetchDashboard('/x')).rejects.toBe(err);
  });
});
