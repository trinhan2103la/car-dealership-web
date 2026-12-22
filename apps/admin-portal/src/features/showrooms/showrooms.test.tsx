import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { ShowroomFormDialog, toShowroomBody, toShowroomValues, type Showroom } from './ShowroomFormDialog';
import { dayErrors, defaultHours, showroomSchema } from './showroomSchema';

vi.mock('@/lib/api/client', () => ({ api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() } }));
vi.mock('@/components/feedback/toast', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), AppToaster: () => null }));

const valid = { name: 'Showroom Q7', address: '1 Nguyễn Văn Linh', province: 'TP.HCM', phone: '0912 345 678', email: '', latitude: '', longitude: '', openingHours: defaultHours() };

describe('showroomSchema + dayErrors', () => {
  it('hợp lệ', () => expect(showroomSchema.safeParse(valid).success).toBe(true));
  it('điện thoại sai', () => expect(showroomSchema.safeParse({ ...valid, phone: '123' }).success).toBe(false));
  it('tọa độ ngoài khoảng', () => {
    expect(showroomSchema.safeParse({ ...valid, latitude: '91' }).success).toBe(false);
    expect(showroomSchema.safeParse({ ...valid, longitude: '-181' }).success).toBe(false);
    expect(showroomSchema.safeParse({ ...valid, latitude: '10.7', longitude: '106.7' }).success).toBe(true);
  });
  it('mỗi ngày: đóng cả ngày hoặc mở < đóng; liệt kê mọi ngày sai', () => {
    const h = defaultHours();
    h[0] = { ...h[0]!, open: '18:00', close: '08:00' };
    h[2] = { ...h[2]!, open: '08:00', close: '08:00' };
    h[3] = { ...h[3]!, open: '', close: '' };
    h[4] = { ...h[4]!, closed: true, open: '25:00', close: '' };
    expect(Object.keys(dayErrors(h)).sort()).toEqual(['monday', 'thursday', 'wednesday']);
  });
});

describe('body', () => {
  it('chuẩn hóa điện thoại, đóng cửa → giờ null', () => {
    const v = { ...valid, openingHours: defaultHours().map((h, i) => (i === 6 ? { ...h, closed: true } : h)) };
    const b = toShowroomBody(v, 'Active');
    expect(b.phone).toBe('+84912345678');
    expect(b.openingHours[6]).toEqual({ day: 'sunday', closed: true, open: null, close: null });
    expect(b.latitude).toBeNull();
  });
});

const showroom: Showroom = {
  id: 's1', name: 'Q7', address: 'a', province: 'HCM', phone: '+84912345678', email: null, status: 'Active', concurrencyStamp: 'st',
  openingHours: [{ day: 'monday', closed: true, open: null, close: null }],
};

describe('ShowroomFormDialog', () => {
  beforeEach(() => vi.clearAllMocks());
  const open = (s?: Showroom) => render(<QueryClientProvider client={new QueryClient()}><ShowroomFormDialog open onOpenChange={vi.fn()} showroom={s} /></QueryClientProvider>);

  it('nạp dữ liệu sửa, ngày thiếu dùng giờ mặc định', () => {
    expect(toShowroomValues(showroom).openingHours[0]!.closed).toBe(true);
    expect(toShowroomValues(showroom).openingHours[1]).toMatchObject({ day: 'tuesday', open: '08:00' });
  });

  it('báo lỗi theo từng ngày và không gọi API', async () => {
    open(showroom);
    await userEvent.clear(screen.getByLabelText('Thứ Ba: giờ mở'));
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Nhập giờ mở và giờ đóng.')).toBeInTheDocument();
    expect(api.put).not.toHaveBeenCalled();
  });

  it('lỗi server theo ngày hiện ở đúng hàng', async () => {
    vi.mocked(api.put).mockRejectedValue(new ApiError({ title: 'x', status: 400, errors: { 'openingHours.friday': ['Giờ mở phải trước giờ đóng'] } }));
    open(showroom);
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Giờ mở phải trước giờ đóng')).toBeInTheDocument();
    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
    expect(vi.mocked(api.put).mock.calls[0]![1]).toMatchObject({ concurrencyStamp: 'st', phone: '+84912345678' });
  });
});