import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { meQueryOptions } from '@/lib/auth';
import type { CarModel } from '../types';
import { PublishPanel } from './PublishPanel';
import { actionsFor, ruleLabel } from './publishRules';

vi.mock('@/lib/api/client', () => ({ api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() } }));
vi.mock('@/components/feedback/toast', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), AppToaster: () => null }));

const model: CarModel = {
  id: 'm1', brandId: 'b1', name: 'Vios', slug: 'vios', status: 'Draft', isFeatured: false, displayOrder: 0,
  concurrencyStamp: 'st', description: '', images: [],
  variants: [{ id: 'v1', carModelId: 'm1', name: 'G', status: 'Draft', contactForPrice: false, bodyType: '', fuel: '', transmission: '', seats: 5, engine: '', power: '', extraSpecs: [], concurrencyStamp: 'vs' }],
};

function renderPanel(permissions: string[], m = model) {
  const qc = new QueryClient();
  qc.setQueryData(meQueryOptions.queryKey, { user: { userId: 'u', email: 'a@b.c', roles: [], permissions } });
  render(<QueryClientProvider client={qc}><PublishPanel model={m} brandSlug="toyota" /></QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.get).mockResolvedValue({ canPublish: false, rules: [{ code: 'SingleCoverImage', passed: false }], invalidImageIds: [] });
});

describe('actionsFor (đúng 5 chuyển hợp lệ)', () => {
  it('khớp máy trạng thái', () => {
    const pairs = (['Draft', 'Published', 'Hidden', 'Archived'] as const).flatMap((s) => actionsFor(s).map((a) => `${s}>${a.to}`));
    expect(pairs.sort()).toEqual(['Draft>Archived', 'Draft>Published', 'Hidden>Archived', 'Hidden>Published', 'Published>Hidden']);
  });
  it('ruleLabel dùng nhãn tiếng Việt theo mã, rơi về message', () => {
    expect(ruleLabel({ code: 'ImageAlt' })).toMatch(/alt/);
    expect(ruleLabel({ code: 'X', message: 'Lạ' })).toBe('Lạ');
  });
});

describe('PublishPanel', () => {
  it('không có Catalog.Publish thì không có nút chuyển trạng thái', () => {
    renderPanel(['Catalog.Edit']);
    expect(screen.queryByRole('button', { name: 'Xuất bản' })).not.toBeInTheDocument();
  });

  it('422 liệt kê MỌI quy tắc vi phạm', async () => {
    vi.mocked(api.post).mockRejectedValue(
      new ApiError({
        title: 'Không thể xuất bản', status: 422,
        rules: [
          { code: 'SingleCoverImage', passed: false, message: 'x' },
          { code: 'DescriptionLength', passed: false, message: 'y' },
          { code: 'BrandActive', passed: true, message: 'z' },
        ],
      }),
    );
    renderPanel(['Catalog.Publish']);
    await userEvent.click(screen.getAllByRole('button', { name: 'Xuất bản' })[0]!);
    const alert = (await screen.findAllByRole('alert'))[0]!;
    expect(alert).toHaveTextContent('còn 2 điều kiện chưa đạt');
    expect(alert).toHaveTextContent('Cần đúng một ảnh bìa');
    expect(alert).toHaveTextContent('Mô tả cần từ 50 đến 5000 ký tự');
    expect(alert).not.toHaveTextContent('Hãng xe phải đang hoạt động');
    expect(api.post).toHaveBeenCalledWith('/api/admin/car-models/m1/transitions', { to: 'Published', concurrencyStamp: 'st' });
  });

  it('Lưu trữ phải xác nhận; Hủy không gọi API', async () => {
    renderPanel(['Catalog.Publish']);
    await userEvent.click(screen.getAllByRole('button', { name: 'Lưu trữ' })[0]!);
    await userEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(api.post).not.toHaveBeenCalled();
  });

  it('xuất bản thành công không hiện checklist lỗi', async () => {
    vi.mocked(api.post).mockResolvedValue({});
    renderPanel(['Catalog.Publish']);
    await userEvent.click(screen.getAllByRole('button', { name: 'Xuất bản' })[0]!);
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(screen.queryByText(/điều kiện chưa đạt/)).not.toBeInTheDocument();
  });

  it('xem trước nội bộ cho mẫu chưa xuất bản', async () => {
    renderPanel(['Catalog.Publish']);
    await userEvent.click(screen.getByRole('button', { name: 'Xem trước' }));
    expect(screen.getByRole('article', { name: 'Bản xem trước' })).toBeInTheDocument();
  });
});