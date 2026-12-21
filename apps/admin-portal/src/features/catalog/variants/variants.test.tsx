import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { VariantFormDialog, toVariantBody } from './VariantFormDialog';
import { variantSchema } from './variantSchema';

vi.mock('@/lib/api/client', () => ({ api: { post: vi.fn(), put: vi.fn(), get: vi.fn(), delete: vi.fn() } }));
vi.mock('@/components/feedback/toast', () => ({ notifySuccess: vi.fn(), notifyError: vi.fn(), AppToaster: () => null }));

const valid = {
  name: 'G', contactForPrice: false, referencePrice: '500000000', bodyType: 'Sedan', fuel: 'Xăng', transmission: 'CVT',
  engine: '1.5L', power: '107 hp', seats: 5, extraSpecs: [],
};

describe('variantSchema', () => {
  it('hợp lệ', () => expect(variantSchema.safeParse(valid).success).toBe(true));
  it('thiếu cả giá và cờ liên hệ → lỗi ở referencePrice', () => {
    const r = variantSchema.safeParse({ ...valid, referencePrice: '' });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(['referencePrice']);
  });
  it('vừa có giá vừa chọn liên hệ → lỗi', () => {
    expect(variantSchema.safeParse({ ...valid, contactForPrice: true }).success).toBe(false);
    expect(variantSchema.safeParse({ ...valid, contactForPrice: true, referencePrice: '' }).success).toBe(true);
  });
  it.each(['0', '-5', '1.5', 'abc', '100000000001'])('giá %s không hợp lệ', (p) =>
    expect(variantSchema.safeParse({ ...valid, referencePrice: p }).success).toBe(false));
  it.each([1, 17, 2.5])('số chỗ %s không hợp lệ', (seats) =>
    expect(variantSchema.safeParse({ ...valid, seats }).success).toBe(false));
  it('tối đa 200 Extra_Spec', () => {
    const spec = { group: 'g', name: 'n', value: 'v', unit: '' };
    expect(variantSchema.safeParse({ ...valid, extraSpecs: Array(200).fill(spec) }).success).toBe(true);
    expect(variantSchema.safeParse({ ...valid, extraSpecs: Array(201).fill(spec) }).success).toBe(false);
  });
});

describe('toVariantBody', () => {
  it('giá liên hệ → referencePrice null; unit rỗng → null', () => {
    const b = toVariantBody({ ...valid, contactForPrice: true, referencePrice: '', extraSpecs: [{ group: 'g', name: 'n', value: 'v', unit: '' }] });
    expect(b.referencePrice).toBeNull();
    expect(b.extraSpecs[0]!.unit).toBeNull();
    expect(toVariantBody(valid).referencePrice).toBe(500000000);
  });
});

function open() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VariantFormDialog open onOpenChange={vi.fn()} carModelId="m1" />
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.clearAllMocks());

describe('VariantFormDialog', () => {
  it('chọn giá liên hệ thì khóa ô giá', async () => {
    open();
    await userEvent.click(screen.getByLabelText('Giá liên hệ'));
    expect(screen.getByLabelText('Giá tham khảo (VND)')).toBeDisabled();
  });

  it('thêm/xóa dòng Extra_Spec', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Thêm thông số' }));
    expect(screen.getByLabelText('Nhóm (dòng 1)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Xóa thông số dòng 1' }));
    expect(screen.queryByLabelText('Nhóm (dòng 1)')).not.toBeInTheDocument();
  });

  it('lỗi theo trường từ server gắn vào đúng ô, kể cả dòng Extra_Spec', async () => {
    vi.mocked(api.post).mockRejectedValue(
      new ApiError({ title: 'Dữ liệu không hợp lệ', status: 400, errors: { 'ExtraSpecs[0].Value': ['Giá trị quá dài'], Name: ['Tên đã có'] } }),
    );
    open();
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Tên phiên bản'), 'G');
    for (const [label, v] of [['Kiểu thân xe', 'Sedan'], ['Nhiên liệu', 'Xăng'], ['Hộp số', 'CVT'], ['Động cơ', '1.5'], ['Công suất', '100']])
      await userEvent.type(within(dialog).getByLabelText(label), v);
    await userEvent.type(within(dialog).getByLabelText('Giá tham khảo (VND)'), '500000000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Thêm thông số' }));
    for (const [label, v] of [['Nhóm (dòng 1)', 'a'], ['Tên (dòng 1)', 'b'], ['Giá trị (dòng 1)', 'c']])
      await userEvent.type(within(dialog).getByLabelText(label), v);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lưu' }));
    expect(await screen.findByText('Giá trị quá dài')).toBeInTheDocument();
    expect(await screen.findByText('Tên đã có')).toBeInTheDocument();
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
  });
});