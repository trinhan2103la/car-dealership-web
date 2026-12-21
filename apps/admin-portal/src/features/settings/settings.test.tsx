import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoleMatrixPage } from '@/features/users/RoleMatrixPage';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { SettingsPage } from './SettingsPage';
import { settingsSchema, toFormValues, toRequestValues } from './settingsSchema';

vi.mock('@/lib/api/client', () => ({ api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() } }));
vi.mock('@/components/feedback/toast', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), AppToaster: () => null }));
vi.mock('@/components/feedback/useUnsavedGuard', () => ({ useUnsavedGuard: () => ({ element: null, blocked: false }) }));

const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
beforeEach(() => vi.clearAllMocks());

describe('settingsSchema', () => {
  const empty = toFormValues();
  it('rỗng hợp lệ (tất cả khóa chưa đặt)', () => expect(settingsSchema.safeParse(empty).success).toBe(true));
  it('URL phải https', () => {
    expect(settingsSchema.safeParse({ ...empty, logo: 'http://a.com/x.png' }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...empty, logo: 'https://a.com/x.png' }).success).toBe(true);
  });
  it('tối đa 5 banner, 10 liên kết', () => {
    const b = { imageUrl: 'https://a.com/1.png', title: '', linkUrl: '' };
    expect(settingsSchema.safeParse({ ...empty, banners: Array(5).fill(b) }).success).toBe(true);
    expect(settingsSchema.safeParse({ ...empty, banners: Array(6).fill(b) }).success).toBe(false);
    const s = { network: 'fb', url: 'https://fb.com/x' };
    expect(settingsSchema.safeParse({ ...empty, socialLinks: Array(11).fill(s) }).success).toBe(false);
  });
  it('giới hạn độ dài SEO', () => {
    expect(settingsSchema.safeParse({ ...empty, seoTitle: 'a'.repeat(71) }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...empty, seoDescription: 'a'.repeat(161) }).success).toBe(false);
  });
  it('hotline và email', () => {
    expect(settingsSchema.safeParse({ ...empty, hotline: '123' }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...empty, hotline: '1900 6750' }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...empty, hotline: '0912 345 678', contactEmail: 'a@b.vn' }).success).toBe(true);
    expect(settingsSchema.safeParse({ ...empty, contactEmail: 'x' }).success).toBe(false);
  });
  it('toRequestValues: rỗng → null, gửi đủ khóa', () => {
    const r = toRequestValues({ ...empty, homeTitle: ' Xin chào ' });
    expect(r.homeTitle).toBe('Xin chào');
    expect(r.logo).toBeNull();
    expect(Object.keys(r).sort()).toEqual(['banners', 'companyAddress', 'contactEmail', 'favicon', 'homeDescription', 'homeTitle', 'hotline', 'logo', 'seoDescription', 'seoTitle', 'socialLinks']);
  });
});

describe('SettingsPage', () => {
  const load = () => vi.mocked(api.get).mockResolvedValue({ values: { homeTitle: 'Cũ', banners: [{ imageUrl: 'https://a.com/1.png', title: 'B1' }] }, concurrencyStamp: 'st1' });

  it('nạp giá trị hiện tại và gửi toàn bộ khóa kèm concurrencyStamp', async () => {
    load();
    vi.mocked(api.put).mockResolvedValue({});
    wrap(<SettingsPage />);
    const title = await screen.findByLabelText('Tiêu đề trang chủ');
    expect(title).toHaveValue('Cũ');
    await userEvent.clear(title);
    await userEvent.type(title, 'Mới');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }));
    await waitFor(() => expect(api.put).toHaveBeenCalled());
    const [path, body] = vi.mocked(api.put).mock.calls[0]!;
    expect(path).toBe('/api/admin/settings');
    expect(body).toMatchObject({ concurrencyStamp: 'st1', values: { homeTitle: 'Mới', logo: null, banners: [{ imageUrl: 'https://a.com/1.png', title: 'B1', linkUrl: null }] } });
  });

  it('lỗi theo từng khóa từ server hiện đúng ô, kể cả banner lồng', async () => {
    load();
    vi.mocked(api.put).mockRejectedValue(new ApiError({ title: 'Dữ liệu không hợp lệ', status: 400, errors: { homeTitle: ['Dài tối đa 120 ký tự.'], 'banners[0].imageUrl': ['URL phải là https.'] } }));
    wrap(<SettingsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Lưu cấu hình' }));
    expect(await screen.findByText('Dài tối đa 120 ký tự.')).toBeInTheDocument();
    expect(await screen.findByText('URL phải là https.')).toBeInTheDocument();
  });

  it('409 → ConflictPanel', async () => {
    load();
    vi.mocked(api.put).mockRejectedValue(new ApiError({ title: 'Dữ liệu đã bị thay đổi', status: 409 }));
    wrap(<SettingsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Lưu cấu hình' }));
    expect(await screen.findByText(/Có người vừa sửa cấu hình này/)).toBeInTheDocument();
  });

  it('thêm banner bị khóa ở 5', async () => {
    vi.mocked(api.get).mockResolvedValue({ values: { banners: Array(5).fill({ imageUrl: 'https://a.com/1.png' }) }, concurrencyStamp: 's' });
    wrap(<SettingsPage />);
    expect(await screen.findByRole('button', { name: 'Thêm banner' })).toBeDisabled();
  });
});

describe('RoleMatrixPage', () => {
  it('hiển thị ma trận chỉ đọc, ô có phạm vi ghi chú showroom, không có nút sửa', async () => {
    vi.mocked(api.get).mockResolvedValue({
      permissions: ['Leads.View', 'Users.Manage'],
      rows: [
        { role: 'SalesStaff', cells: [{ permission: 'Leads.View', granted: true, scope: 'Showroom_Scope' }, { permission: 'Users.Manage', granted: false }] },
        { role: 'SuperAdmin', cells: [{ permission: 'Leads.View', granted: true }, { permission: 'Users.Manage', granted: true }] },
      ],
    });
    wrap(<RoleMatrixPage />);
    expect(await screen.findByText('Nhân viên bán hàng')).toBeInTheDocument();
    expect(screen.getByText('Trong showroom được gán')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getAllByLabelText('Có quyền')).toHaveLength(3);
  });
});