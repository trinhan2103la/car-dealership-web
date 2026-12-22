import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { UserFormDialog, userErrorMessage } from './UserFormDialog';
import { createUserSchema, editRolesSchema } from './userSchema';
import type { AdminUser } from './types';

vi.mock('@/lib/api/client', () => ({ api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() } }));
vi.mock('@/components/feedback/toast', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), AppToaster: () => null }));

const ok = { email: 'a@b.com', password: 'Aa1!Zq8#wLpX2mNv', roles: ['Viewer' as const], showroomIds: [] as string[] };

describe('userSchema', () => {
  it('hợp lệ', () => expect(createUserSchema.safeParse(ok).success).toBe(true));
  it.each(['short', 'a'.repeat(129)])('mật khẩu %# ngoài 12–128', (password) =>
    expect(createUserSchema.safeParse({ ...ok, password }).success).toBe(false));
  it('mật khẩu 12 và 128 ký tự được chấp nhận', () => {
    expect(createUserSchema.safeParse({ ...ok, password: 'a'.repeat(12) }).success).toBe(true);
    expect(createUserSchema.safeParse({ ...ok, password: 'a'.repeat(128) }).success).toBe(true);
  });
  it('cần ≥ 1 Role', () => expect(createUserSchema.safeParse({ ...ok, roles: [] }).success).toBe(false));
  it('SalesStaff cần ≥ 1 showroom; Role khác thì không', () => {
    expect(createUserSchema.safeParse({ ...ok, roles: ['SalesStaff'] }).success).toBe(false);
    expect(createUserSchema.safeParse({ ...ok, roles: ['SalesStaff'], showroomIds: ['s1'] }).success).toBe(true);
    expect(editRolesSchema.safeParse({ roles: ['SalesStaff'], showroomIds: [] }).success).toBe(false);
    expect(editRolesSchema.safeParse({ roles: ['Viewer'], showroomIds: [] }).success).toBe(true);
  });
});

describe('userErrorMessage', () => {
  it('nhận ra 422 SuperAdmin cuối cùng', () => {
    const e = new ApiError({ title: 'Không thể thực hiện thao tác', status: 422, code: 'Identity:LastSuperAdmin' });
    expect(userErrorMessage(e)).toMatch(/ít nhất một SuperAdmin/);
    expect(userErrorMessage(new ApiError({ title: 'x', status: 422, code: 'Other' }))).toBeUndefined();
  });
});

const user: AdminUser = { id: 'u1', email: 'sales@b.com', isActive: true, roles: ['SalesStaff'], concurrencyStamp: 'st', creationTime: '' };

function open(u?: AdminUser) {
  vi.mocked(api.get).mockImplementation(async (path: string) => {
    if (path.includes('/api/admin/showrooms')) return { totalCount: 2, items: [{ id: 's1', name: 'Showroom 1', status: 'Active' }, { id: 's2', name: 'Showroom 2', status: 'Active' }] };
    return { showroomIds: ['s1'] };
  });
  const onOpenChange = vi.fn();
  render(<QueryClientProvider client={new QueryClient()}><UserFormDialog open onOpenChange={onOpenChange} user={u} /></QueryClientProvider>);
  return { onOpenChange };
}

describe('UserFormDialog', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chỉ hiện phần Showroom khi chọn SalesStaff', async () => {
    open();
    expect(screen.queryByText('Showroom được phép truy cập')).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/Nhân viên bán hàng/));
    expect(await screen.findByText('Showroom được phép truy cập')).toBeInTheDocument();
    expect(await screen.findByLabelText('Showroom 1')).toBeInTheDocument();
  });

  it('tạo SalesStaff: POST user rồi PUT scope', async () => {
    vi.mocked(api.post).mockResolvedValue({ id: 'new-id' });
    vi.mocked(api.put).mockResolvedValue({});
    const { onOpenChange } = open();
    await userEvent.type(screen.getByLabelText('Email'), 'new@b.com');
    await userEvent.type(screen.getByLabelText('Mật khẩu'), 'Aa1!Zq8#wLpX2mNv');
    await userEvent.click(screen.getByLabelText(/Nhân viên bán hàng/));
    await userEvent.click(await screen.findByLabelText('Showroom 2'));
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(api.post).toHaveBeenCalledWith('/api/admin/users', { email: 'new@b.com', password: 'Aa1!Zq8#wLpX2mNv', roles: ['SalesStaff'] });
    expect(api.put).toHaveBeenCalledWith('/api/admin/users/new-id/showrooms', { showroomIds: ['s2'] });
  });

  it('SalesStaff không chọn showroom: báo lỗi, không gọi API', async () => {
    open();
    await userEvent.type(screen.getByLabelText('Email'), 'new@b.com');
    await userEvent.type(screen.getByLabelText('Mật khẩu'), 'Aa1!Zq8#wLpX2mNv');
    await userEvent.click(screen.getByLabelText(/Nhân viên bán hàng/));
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText(/Chọn ít nhất một showroom/)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('sửa Role: nạp scope hiện có và gửi concurrencyStamp', async () => {
    vi.mocked(api.put).mockResolvedValue({});
    open(user);
    await waitFor(() => expect(screen.getByLabelText('Showroom 1')).toBeChecked());
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/admin/users/u1/roles', { roles: ['SalesStaff'], concurrencyStamp: 'st' }));
    expect(api.put).toHaveBeenCalledWith('/api/admin/users/u1/showrooms', { showroomIds: ['s1'] });
  });

  it('422 SuperAdmin cuối cùng hiện thông báo rõ trong hộp thoại', async () => {
    vi.mocked(api.put).mockRejectedValue(new ApiError({ title: 'Không thể thực hiện thao tác', status: 422, code: 'Identity:LastSuperAdmin' }));
    open({ ...user, roles: ['SuperAdmin'] });
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ít nhất một SuperAdmin');
  });

  it('409 trùng email hiện ở trường email', async () => {
    vi.mocked(api.post).mockRejectedValue(new ApiError({ title: 'Trùng', status: 409, field: 'email', detail: 'Email đã được dùng.' }));
    open();
    await userEvent.type(screen.getByLabelText('Email'), 'dup@b.com');
    await userEvent.type(screen.getByLabelText('Mật khẩu'), 'Aa1!Zq8#wLpX2mNv');
    await userEvent.click(screen.getByLabelText(/Người xem báo cáo/));
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Email đã được dùng.')).toBeInTheDocument();
  });
});