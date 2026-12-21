import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/api/client';
import { uploadForm } from '@/lib/api/upload';
import type { VehicleImage } from '../types';
import { ImageGallery } from './ImageGallery';
import { ImageUploader } from './ImageUploader';
import { altError, moveItem, validateImageFile } from './imageRules';

vi.mock('@/lib/api/client', () => ({ api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() } }));
vi.mock('@/lib/api/upload', () => ({ uploadForm: vi.fn() }));
vi.mock('@/components/feedback/toast', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), AppToaster: () => null }));

const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
beforeEach(() => vi.clearAllMocks());

describe('imageRules', () => {
  it('validateImageFile: loại, kích thước', () => {
    expect(validateImageFile({ name: 'a.jpg', size: 1000, type: 'image/jpeg' })).toBeUndefined();
    expect(validateImageFile({ name: 'a.jpg', size: 5_242_880, type: 'image/jpeg' })).toBeUndefined();
    expect(validateImageFile({ name: 'a.jpg', size: 5_242_881, type: 'image/jpeg' })).toMatch(/5 MB/);
    expect(validateImageFile({ name: 'a.gif', size: 10, type: 'image/gif' })).toMatch(/JPEG, PNG hoặc WebP/);
    expect(validateImageFile({ name: 'a.png', size: 0, type: 'image/png' })).toMatch(/rỗng/);
  });
  it('altError 5–150 ký tự', () => {
    expect(altError('abcd')).toBeTruthy();
    expect(altError('abcde')).toBeUndefined();
    expect(altError('a'.repeat(150))).toBeUndefined();
    expect(altError('a'.repeat(151))).toBeTruthy();
  });
  it('moveItem', () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
    expect(moveItem([1, 2, 3], 0, 5)).toEqual([1, 2, 3]);
  });
});

describe('ImageUploader', () => {
  const file = (name: string, size: number, type: string) => {
    const f = new File(['x'], name, { type });
    Object.defineProperty(f, 'size', { value: size });
    return f;
  };
  it('từ chối file sai định dạng/quá lớn ở client, không gọi server', async () => {
    wrap(<ImageUploader carModelId="m1" currentCount={0} />);
    await userEvent.upload(screen.getByLabelText(/Chọn ảnh/, { selector: 'input' }), [
      file('a.gif', 10, 'image/gif'), file('big.png', 6_000_000, 'image/png'),
    ], { applyAccept: false });
    expect(await screen.findByRole('alert')).toHaveTextContent('a.gif');
    expect(screen.getByRole('alert')).toHaveTextContent('big.png');
    expect(uploadForm).not.toHaveBeenCalled();
  });
  it('tải ảnh hợp lệ lên và hiện Xong', async () => {
    vi.mocked(uploadForm).mockResolvedValue({});
    wrap(<ImageUploader carModelId="m1" currentCount={1} />);
    await userEvent.upload(screen.getByLabelText(/Chọn ảnh/, { selector: 'input' }), file('ok.jpg', 1000, 'image/jpeg'));
    await waitFor(() => expect(screen.getByText('Xong')).toBeInTheDocument());
    expect(uploadForm).toHaveBeenCalledWith('/api/admin/car-models/m1/images', expect.any(FormData), expect.any(Function));
  });
  it('khóa chọn ảnh khi đủ 30 ảnh', () => {
    wrap(<ImageUploader carModelId="m1" currentCount={30} />);
    expect(screen.getByLabelText(/Chọn ảnh/, { selector: 'input' })).toBeDisabled();
  });
});

const imgs: VehicleImage[] = [
  { id: 'a', storageKey: 'ka', alt: 'Ảnh trước xe', displayOrder: 0, isCover: true },
  { id: 'b', storageKey: 'kb', alt: 'Ảnh bên hông', displayOrder: 1, isCover: false },
  { id: 'c', storageKey: 'kc', alt: 'Ảnh nội thất', displayOrder: 2, isCover: false },
];

describe('ImageGallery', () => {
  it('nút Xuống/Lên đổi thứ tự rồi lưu đúng thứ tự + cover', async () => {
    vi.mocked(api.put).mockResolvedValue({});
    wrap(<ImageGallery carModelId="m1" images={imgs} />);
    expect(screen.getByRole('button', { name: 'Lưu thứ tự' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Chuyển ảnh 1 xuống' }));
    await userEvent.click(screen.getAllByRole('radio')[2]!);
    await userEvent.click(screen.getByRole('button', { name: 'Lưu thứ tự' }));
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/admin/car-models/m1/images/order', { imageIds: ['b', 'a', 'c'], coverImageId: 'c' }));
  });
  it('chỉ một radio cover được chọn', async () => {
    wrap(<ImageGallery carModelId="m1" images={imgs} />);
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.filter((r) => r.checked)).toHaveLength(1);
    await userEvent.click(radios[1]!);
    expect((screen.getAllByRole('radio') as HTMLInputElement[]).filter((r) => r.checked)).toHaveLength(1);
  });
  it('xóa phải qua xác nhận; Hủy không gọi API', async () => {
    vi.mocked(api.delete).mockResolvedValue(undefined);
    wrap(<ImageGallery carModelId="m1" images={imgs} />);
    await userEvent.click(screen.getByRole('button', { name: 'Xóa ảnh 2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(api.delete).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Xóa ảnh 2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Xóa ảnh' }));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/admin/car-models/m1/images/b'));
  });
  it('alt ngắn hơn 5 ký tự: báo lỗi và khóa nút lưu', async () => {
    wrap(<ImageGallery carModelId="m1" images={imgs} />);
    const alt = screen.getByLabelText('Mô tả ảnh (alt) a');
    await userEvent.clear(alt);
    await userEvent.type(alt, 'abc');
    expect(screen.getByText(/từ 5 đến 150/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Lưu mô tả' })[0]).toBeDisabled();
  });
});