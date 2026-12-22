import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { BrandFormDialog } from './BrandFormDialog';
import type { Brand } from '../types';

vi.mock('@/lib/api/client', () => ({
  api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/components/feedback/toast', () => ({
  notifySuccess: vi.fn(),
  notifyError: vi.fn(),
  AppToaster: () => null,
}));

const brand: Brand = {
  id: 'b1', name: 'Toyota', slug: 'toyota', status: 'Active', displayOrder: 1, logoKey: null, isDemo: false, concurrencyStamp: 'st1',
};

function open(props: { brand?: Brand } = {}) {
  const onOpenChange = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BrandFormDialog open onOpenChange={onOpenChange} {...props} />
    </QueryClientProvider>,
  );
  return { onOpenChange };
}

beforeEach(() => vi.clearAllMocks());

describe('BrandFormDialog', () => {
  it('gợi ý Slug từ tên khi tạo, bỏ dấu', async () => {
    open();
    await userEvent.type(screen.getByLabelText(/Tên thương hiệu/), 'Đà Lạt Motor');
    expect(screen.getByLabelText(/^Slug/)).toHaveValue('da-lat-motor');
  });

  it('sửa Slug tay thì không bị ghi đè nữa', async () => {
    open();
    await userEvent.type(screen.getByLabelText(/^Slug/), 'tuy-chinh');
    await userEvent.type(screen.getByLabelText(/Tên thương hiệu/), 'Abc');
    expect(screen.getByLabelText(/^Slug/)).toHaveValue('tuy-chinh');
  });

  it('báo lỗi khi tên rỗng, không gọi API', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Nhập tên hãng.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('tạo mới gửi đúng body và đóng hộp thoại', async () => {
    vi.mocked(api.post).mockResolvedValue({});
    const { onOpenChange } = open();
    await userEvent.type(screen.getByLabelText(/Tên thương hiệu/), 'Kia');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(api.post).toHaveBeenCalledWith('/api/admin/brands', {
      name: 'Kia', slug: 'kia', displayOrder: 0, logoKey: null, status: 'Active',
    });
  });

  it('sửa gửi kèm concurrencyStamp', async () => {
    vi.mocked(api.put).mockResolvedValue({});
    open({ brand });
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(api.put).toHaveBeenCalled());
    expect(vi.mocked(api.put).mock.calls[0]![1]).toMatchObject({ concurrencyStamp: 'st1', slug: 'toyota' });
  });

  it('409 trùng Slug hiện cạnh trường Slug và giữ hộp thoại mở', async () => {
    vi.mocked(api.post).mockRejectedValue(
      new ApiError({ title: 'Trùng', status: 409, field: 'slug', detail: 'Slug đã được dùng' }),
    );
    const { onOpenChange } = open();
    await userEvent.type(screen.getByLabelText(/Tên thương hiệu/), 'Kia');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Slug đã được dùng')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('409 xung đột phiên bản (không có field) hiện thông báo chung', async () => {
    vi.mocked(api.put).mockRejectedValue(new ApiError({ title: 'Dữ liệu đã bị thay đổi, tải lại và thử lại', status: 409 }));
    open({ brand });
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Dữ liệu đã bị thay đổi');
  });
});