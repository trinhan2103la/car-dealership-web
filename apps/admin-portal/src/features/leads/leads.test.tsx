import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Suspense } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseTableState } from '@/components/data-table/tableState';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { meQueryOptions } from '@/lib/auth';
import { LeadDetailSheet } from './LeadDetailSheet';
import { leadsQueryPath, leadsTableConfig, LeadsPage } from './LeadsPage';
import type { LeadDetail, LeadListItem } from './types';
vi.mock('@/lib/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/client')>('@/lib/api/client');
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } };
});
vi.mock('@/components/data-table/useTableState', async () => {
  const { parseTableState, reduceTableState } = await import('@/components/data-table/tableState');
  return { useTableState: (cfg: never) => [parseTableState({}, cfg), vi.fn(), reduceTableState] };
});
const ITEM: LeadListItem = {
  id: 'l1', referenceCode: 'LD-2612-ABC234', type: 'Consultation', status: 'New', fullName: 'Nguyễn An',
  phoneMasked: '09xx xxx 678', emailMasked: 'a***@example.com', isPossibleDuplicate: true, creationTime: '2026-12-01T03:00:00Z',
};
const DETAIL: LeadDetail = {
  id: 'l1', referenceCode: 'LD-2612-ABC234', type: 'Consultation', status: 'New', fullName: 'Nguyễn An', phone: '+84912345678',
  email: 'an@example.com', consentAt: '2026-12-01T03:00:00Z', consentVersion: '2026-11-v1', isPossibleDuplicate: true,
  duplicateOfId: 'l0', concurrencyStamp: 's1', creationTime: '2026-12-01T03:00:00Z',
  allowedTargets: ['Contacted', 'Closed', 'Spam'],
  history: [{ id: 'h1', createdAt: '2026-12-01T04:00:00Z', actorEmail: 'sale@example.com', note: 'Gọi lại sau 17h' }],
  related: [{ id: 'l0', referenceCode: 'LD-2612-XYZ789', type: 'Consultation', status: 'Contacted', creationTime: '2026-11-30T03:00:00Z' }],
};
function setup(permissions: string[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(meQueryOptions.queryKey, { user: { userId: 'u', email: 'a@b.c', roles: [], permissions } } as never);
  return (ui: React.ReactNode) =>
    render(
      <QueryClientProvider client={qc}>
        <Suspense fallback="…">{ui}</Suspense>
      </QueryClientProvider>,
    );
}
const getMock = vi.mocked(api.get);
const postMock = vi.mocked(api.post);
beforeEach(() => {
  getMock.mockReset();
  postMock.mockReset();
  getMock.mockImplementation(async (path: string) => {
    if (path.startsWith('/api/admin/leads/')) return DETAIL as never;
    if (path.startsWith('/api/admin/leads')) return { totalCount: 1, items: [ITEM] } as never;
    return { totalCount: 0, items: [] } as never;
  });
});
describe('leadsQueryPath', () => {
  it('tối đa 50/trang; lọc AND, ngày tạo hai biên theo +07:00', () => {
    const cfg = leadsTableConfig([{ value: 's1', label: 'S1' }], []);
    expect(parseTableState({ pageSize: '100' }, cfg).pageSize).toBe(50);
    const state = parseTableState({ type: 'Consultation', status: 'New', showroomId: 's1', isPossibleDuplicate: 'true', createdFrom: '2026-12-01', createdTo: '2026-12-31' }, cfg);
    const url = new URL(leadsQueryPath(state), 'http://x');
    expect(url.pathname).toBe('/api/admin/leads');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      page: '1', pageSize: '50', type: 'Consultation', status: 'New', showroomId: 's1', isPossibleDuplicate: 'true',
      from: '2026-11-30T17:00:00.000Z', to: '2026-12-31T16:59:59.999Z',
    });
  });
});
describe('LeadsPage', () => {
  it('danh sách chỉ hiện SĐT/email đã che và cờ Có thể trùng', async () => {
    setup(['Leads.View'])(<LeadsPage />);
    expect(await screen.findByText('Nguyễn An')).toBeInTheDocument();
    expect(screen.getByText(/09xx xxx 678 · a\*\*\*@example\.com/)).toBeInTheDocument();
    expect(screen.queryByText('+84912345678')).not.toBeInTheDocument();
    expect(within(screen.getByText('Nguyễn An').closest('tr')!).getByText('Có thể trùng')).toBeInTheDocument();
  });
});
describe('LeadDetailSheet', () => {
  it('chi tiết đầy đủ, Lead liên quan, lịch sử; Viewer không thấy thao tác', async () => {
    setup(['Leads.View'])(<LeadDetailSheet id="l1" onOpenChange={() => {}} onSelect={() => {}} />);
    expect(await screen.findByText('+84 912 345 678')).toBeInTheDocument();
    expect(screen.getByText('an@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'LD-2612-XYZ789' })).toBeInTheDocument();
    expect(screen.getByText(/Gọi lại sau 17h/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đã liên hệ' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thêm ghi chú' })).not.toBeInTheDocument();
  });
  it('404 → "Không tìm thấy"', async () => {
    getMock.mockRejectedValue(new ApiError({ status: 404, title: 'Không tìm thấy', code: 'NotFound' }));
    setup(['Leads.View'])(<LeadDetailSheet id="nope" onOpenChange={() => {}} onSelect={() => {}} />);
    expect(await screen.findByText(/Không tìm thấy lead/)).toBeInTheDocument();
  });
  it('chỉ hiện đích hợp lệ; lý do 4 ký tự lỗi trường, không gọi API; đủ thì gửi kèm concurrencyStamp', async () => {
    postMock.mockResolvedValue({ ...DETAIL, status: 'Closed', allowedTargets: [] } as never);
    setup(['Leads.View', 'Leads.Manage'])(<LeadDetailSheet id="l1" onOpenChange={() => {}} onSelect={() => {}} />);
    await screen.findByText('+84 912 345 678');
    expect(screen.getByRole('button', { name: 'Đã liên hệ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đánh dấu Spam…' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng lead…' }));
    const reason = screen.getByLabelText(/Lý do đóng lead/);
    fireEvent.change(reason, { target: { value: 'abcd' } });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận đã đóng/ }));
    expect(reason).toHaveAccessibleDescription('Lý do phải dài 5–500 ký tự.');
    expect(postMock).not.toHaveBeenCalled();
    fireEvent.change(reason, { target: { value: 'Khách đã mua xe' } });
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận đã đóng/ }));
    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith('/api/admin/leads/l1/transitions', { to: 'Closed', reason: 'Khách đã mua xe', concurrencyStamp: 's1' }),
    );
    expect(await screen.findByText(/Trạng thái kết thúc/)).toBeInTheDocument();
  });
  it('409 → thông báo và nút Tải lại; 422 → thông báo của server', async () => {
    postMock.mockRejectedValueOnce(new ApiError({ status: 409, title: 'Dữ liệu đã bị thay đổi', code: 'Conflict' }));
    postMock.mockRejectedValueOnce(new ApiError({ status: 422, title: 'Không thể thực hiện thao tác', detail: 'Không thể chuyển từ Closed sang Contacted.', code: 'Lead:InvalidTransition' }));
    setup(['Leads.Manage'])(<LeadDetailSheet id="l1" onOpenChange={() => {}} onSelect={() => {}} />);
    await screen.findByText('+84 912 345 678');
    fireEvent.click(screen.getByRole('button', { name: 'Đã liên hệ' }));
    const conflict = await screen.findByRole('alert');
    expect(conflict).toHaveTextContent(/người khác thay đổi/);
    expect(within(conflict).getByRole('button', { name: 'Tải lại' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Đã liên hệ' }));
    expect(await screen.findByText('Không thể chuyển từ Closed sang Contacted.')).toBeInTheDocument();
  });
  it('ghi chú rỗng lỗi trường; hợp lệ gửi đã trim', async () => {
    postMock.mockResolvedValue(DETAIL as never);
    setup(['Leads.Manage'])(<LeadDetailSheet id="l1" onOpenChange={() => {}} onSelect={() => {}} />);
    await screen.findByText('+84 912 345 678');
    fireEvent.click(screen.getByRole('button', { name: 'Thêm ghi chú' }));
    expect(screen.getByLabelText('Ghi chú')).toHaveAccessibleDescription('Ghi chú dài 1–2000 ký tự.');
    fireEvent.change(screen.getByLabelText('Ghi chú'), { target: { value: '  Hẹn thứ Bảy  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Thêm ghi chú' }));
    await waitFor(() => expect(postMock).toHaveBeenCalledWith('/api/admin/leads/l1/notes', { note: 'Hẹn thứ Bảy' }));
  });
});
