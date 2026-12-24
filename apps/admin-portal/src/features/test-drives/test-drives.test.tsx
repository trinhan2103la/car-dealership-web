import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Suspense } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseTableState } from '@/components/data-table/tableState';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { meQueryOptions } from '@/lib/auth';
import type { LeadListItem } from '../leads/types';
import { testDrivesQueryPath, testDrivesTableConfig, TestDrivesPage } from './TestDrivesPage';
vi.mock('@/lib/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/client')>('@/lib/api/client');
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } };
});
vi.mock('@/components/data-table/useTableState', async () => {
  const { parseTableState, reduceTableState } = await import('@/components/data-table/tableState');
  return { useTableState: (cfg: never) => [parseTableState({}, cfg), vi.fn(), reduceTableState] };
});
const base = { type: 'TestDrive', phoneMasked: '09xx xxx 678', isPossibleDuplicate: false, creationTime: '2026-12-01T03:00:00Z', carModelId: 'm1', showroomId: 's1' } as const;
const ROWS: LeadListItem[] = [
  { ...base, id: 'r', referenceCode: 'LD-2612-AAAAAA', status: 'Registered', fullName: 'Khách Đăng Ký', preferredAt: '2099-12-02T03:00:00Z' },
  { ...base, id: 'c', referenceCode: 'LD-2612-BBBBBB', status: 'Confirmed', fullName: 'Khách Xác Nhận', preferredAt: '2099-12-02T03:00:00Z', confirmedSlotAt: '2099-12-02T04:00:00Z' },
  { ...base, id: 'd', referenceCode: 'LD-2612-CCCCCC', status: 'Completed', fullName: 'Khách Xong' },
];
function setup(permissions: string[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(meQueryOptions.queryKey, { user: { userId: 'u', email: 'a@b.c', roles: [], permissions } } as never);
  render(
    <QueryClientProvider client={qc}>
      <Suspense fallback="…">
        <TestDrivesPage />
      </Suspense>
    </QueryClientProvider>,
  );
}
const postMock = vi.mocked(api.post);
beforeEach(() => {
  postMock.mockReset();
  vi.mocked(api.get).mockImplementation(async (path: string) => {
    if (path.startsWith('/api/admin/test-drives')) return { totalCount: 3, items: ROWS } as never;
    if (path.startsWith('/api/admin/showrooms'))
      return { totalCount: 1, items: [{ id: 's1', name: 'Showroom Quận 7', openingHours: [{ day: 'saturday', closed: false, open: '08:00', close: '17:00' }] }] } as never;
    if (path.startsWith('/api/admin/car-models')) return { totalCount: 1, items: [{ id: 'm1', name: 'Vios' }] } as never;
    return { totalCount: 0, items: [] } as never;
  });
});
describe('testDrivesQueryPath', () => {
  it('khoảng ngày lái thử hai biên +07:00, lọc AND', () => {
    const cfg = testDrivesTableConfig([{ value: 's1', label: 'S' }], [{ value: 'm1', label: 'V' }]);
    const state = parseTableState({ status: 'Confirmed', showroomId: 's1', carModelId: 'm1', slotFrom: '2026-12-02', slotTo: '2026-12-02' }, cfg);
    expect(Object.fromEntries(new URL(testDrivesQueryPath(state), 'http://x').searchParams)).toEqual({
      page: '1', pageSize: '50', status: 'Confirmed', showroomId: 's1', carModelId: 'm1',
      from: '2026-12-01T17:00:00.000Z', to: '2026-12-02T16:59:59.999Z',
    });
  });
});
describe('TestDrivesPage', () => {
  it('thao tác theo trạng thái; Viewer không thấy nút', async () => {
    setup(['Leads.View']);
    expect(await screen.findByText('Khách Đăng Ký')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xác nhận' })).not.toBeInTheDocument();
  });
  it('Registered: Xác nhận/Hủy; Confirmed: Hoàn thành/Hủy; kết thúc: không nút', async () => {
    setup(['Leads.Manage']);
    const reg = (await screen.findByText('Khách Đăng Ký')).closest('tr')!;
    expect(within(reg).getByRole('button', { name: 'Xác nhận' })).toBeInTheDocument();
    const conf = screen.getByText('Khách Xác Nhận').closest('tr')!;
    expect(within(conf).getByRole('button', { name: 'Hoàn thành' })).toBeInTheDocument();
    expect(within(screen.getByText('Khách Xong').closest('tr')!).getByText('Trạng thái kết thúc')).toBeInTheDocument();
    expect(await within(reg).findByText('Vios')).toBeInTheDocument();
  });
  it('xác nhận ngoài giờ → hiển thị lỗi 422 của server; gửi giờ +07:00', async () => {
    postMock.mockRejectedValue(
      new ApiError({ status: 422, title: 'Không thể thực hiện thao tác', detail: 'Thời điểm xác nhận phải nằm trong giờ mở cửa của showroom.', code: 'TestDrive:RuleViolation' }),
    );
    setup(['Leads.Manage']);
    const reg = (await screen.findByText('Khách Đăng Ký')).closest('tr')!;
    fireEvent.click(within(reg).getByRole('button', { name: 'Xác nhận' }));
    const dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByLabelText(/Thời điểm xác nhận/);
    expect(input).toHaveValue('2099-12-02T10:00');
    await waitFor(() => expect(within(dialog).getByText(/T7 08:00–17:00/)).toBeInTheDocument());
    fireEvent.change(input, { target: { value: '2099-12-02T19:00' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận lịch' }));
    expect(await within(dialog).findByText('Thời điểm xác nhận phải nằm trong giờ mở cửa của showroom.')).toBeInTheDocument();
    expect(postMock).toHaveBeenCalledWith('/api/admin/test-drives/r/transitions', { to: 'Confirmed', confirmedSlotAt: '2099-12-02T19:00:00+07:00' });
  });
  it('hủy thiếu nguồn bị chặn, không gọi API; đủ thì gửi lý do + nguồn', async () => {
    postMock.mockResolvedValue({} as never);
    setup(['Leads.Manage']);
    const conf = (await screen.findByText('Khách Xác Nhận')).closest('tr')!;
    fireEvent.click(within(conf).getByRole('button', { name: 'Hủy' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Lý do hủy/), { target: { value: 'Khách bận' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hủy lịch' }));
    expect(within(dialog).getByText('Chọn nguồn hủy.')).toBeInTheDocument();
    expect(postMock).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByLabelText('Khách hàng'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Hủy lịch' }));
    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith('/api/admin/test-drives/c/transitions', { to: 'Cancelled', reason: 'Khách bận', cancelSource: 'Customer' }),
    );
  });
});
