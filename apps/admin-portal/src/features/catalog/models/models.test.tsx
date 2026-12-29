import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import type { Brand, CarModel } from '../types';
import { ModelForm } from './ModelForm';

vi.mock('@/lib/api/client', () => ({
  api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/components/feedback/toast', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), AppToaster: () => null }));
vi.mock('@/components/feedback/useUnsavedGuard', () => ({ useUnsavedGuard: () => ({ element: null, blocked: false }) }));

const brands: Brand[] = [
  { id: 'b1', name: 'Toyota', slug: 'toyota', status: 'Active', displayOrder: 0, isDemo: false, concurrencyStamp: 's' },
];
const model: CarModel = {
  id: 'm1', brandId: 'b1', name: 'Vios', slug: 'vios', status: 'Draft', isFeatured: false, displayOrder: 0,
  concurrencyStamp: 'st1', description: 'Mô tả', variants: [], images: [],
};

function renderForm(m?: CarModel, onCreated = vi.fn()) {
  const qc = new QueryClient();
  const invalidate = vi.spyOn(qc, 'invalidateQueries');
  render(
    <QueryClientProvider client={qc}>
      <ModelForm model={m} brands={brands} onCreated={onCreated} />
    </QueryClientProvider>,
  );
  return { invalidate, onCreated };
}

beforeEach(() => vi.clearAllMocks());

describe('ModelForm', () => {
  it('tạo mới: bắt buộc chọn hãng', async () => {
    renderForm();
    await userEvent.type(screen.getByLabelText(/^Tên mẫu xe/), 'Camry');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Chọn hãng xe.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('tạo mới thành công gọi onCreated với id mới', async () => {
    vi.mocked(api.post).mockResolvedValue({ id: 'new-id' });
    const { onCreated } = renderForm();
    await userEvent.click(screen.getByRole('combobox', { name: /^Hãng xe/ }));
    await userEvent.click(screen.getByRole('option', { name: 'Toyota' }));
    await userEvent.type(screen.getByLabelText(/^Tên mẫu xe/), 'Camry');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('new-id'));
    expect(vi.mocked(api.post).mock.calls[0]![1]).toMatchObject({ brandId: 'b1', slug: 'camry' });
  });

  it('sửa gửi concurrencyStamp, không cho đổi hãng', async () => {
    vi.mocked(api.put).mockResolvedValue({});
    renderForm(model);
    expect(screen.getByLabelText(/^Hãng xe/)).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/^Tên mẫu xe/), ' 2');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(api.put).toHaveBeenCalled());
    expect(vi.mocked(api.put).mock.calls[0]![1]).toMatchObject({ concurrencyStamp: 'st1', name: 'Vios 2' });
  });

  it('409 xung đột: hiện ConflictPanel, giữ nguyên nội dung đang nhập, tải lại bản mới', async () => {
    vi.mocked(api.put).mockRejectedValue(new ApiError({ title: 'Dữ liệu đã bị thay đổi', status: 409 }));
    const { invalidate } = renderForm(model);
    await userEvent.type(screen.getByLabelText(/^Tên mẫu xe/), ' bản của tôi');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText(/Có người vừa sửa mẫu xe này/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Tên mẫu xe/)).toHaveValue('Vios bản của tôi');
    await userEvent.click(screen.getByRole('button', { name: 'Tải bản mới nhất' }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['car-models', 'm1'] });
  });

  it('409 trùng Slug không phải xung đột: hiện ở trường Slug', async () => {
    vi.mocked(api.put).mockRejectedValue(new ApiError({ title: 'Trùng', status: 409, field: 'slug', detail: 'Slug đã tồn tại' }));
    renderForm(model);
    await userEvent.type(screen.getByLabelText(/^Tên mẫu xe/), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Slug đã tồn tại')).toBeInTheDocument();
    expect(screen.queryByText(/Có người vừa sửa/)).not.toBeInTheDocument();
  });
});