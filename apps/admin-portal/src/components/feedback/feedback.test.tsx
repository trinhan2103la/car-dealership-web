import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { applyFieldErrors, normalizeFieldKey } from '@/lib/form/applyFieldErrors';
import { ConfirmDialog } from './ConfirmDialog';
import { SubmitButton } from './SubmitButton';
import { ERROR_TOAST_MS, SUCCESS_TOAST_MS } from './toast';

const dialog = (over: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) => {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <ConfirmDialog open onOpenChange={onOpenChange} title="Ngừng hoạt động hãng xe" entityName="Toyota" consequence="Các mẫu xe thuộc hãng sẽ bị ẩn." onConfirm={onConfirm} {...over} />,
  );
  return { onConfirm, onOpenChange };
};

describe('ConfirmDialog', () => {
  it('nêu tên thực thể và hậu quả', () => {
    dialog();
    expect(screen.getByText('Toyota')).toBeInTheDocument();
    expect(screen.getByText(/sẽ bị ẩn/)).toBeInTheDocument();
  });
  it('Hủy và Esc không gửi request', async () => {
    const { onConfirm, onOpenChange } = dialog();
    await userEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    await userEvent.keyboard('{Escape}');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it('Xác nhận gọi onConfirm; pending khóa nút', async () => {
    const { onConfirm } = dialog();
    await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
  it('pending: cả hai nút disabled', () => {
    dialog({ pending: true });
    expect(screen.getByRole('button', { name: 'Hủy' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Đang xử lý…' })).toBeDisabled();
  });
});

describe('SubmitButton', () => {
  it('disabled + nhãn đang lưu khi pending', () => {
    render(<SubmitButton pending>Lưu</SubmitButton>);
    expect(screen.getByRole('button', { name: 'Đang lưu…' })).toBeDisabled();
  });
});

describe('toast', () => {
  it('toast thành công tồn tại ít nhất 3 giây', () => {
    expect(SUCCESS_TOAST_MS).toBeGreaterThanOrEqual(3000);
  });
  it('toast lỗi cũng tự đóng, nhưng ở lâu hơn toast thành công', () => {
    expect(Number.isFinite(ERROR_TOAST_MS)).toBe(true);
    expect(ERROR_TOAST_MS).toBeGreaterThan(SUCCESS_TOAST_MS);
  });
});

describe('applyFieldErrors', () => {
  it('chuẩn hóa khóa PascalCase và lồng nhau', () => {
    expect(normalizeFieldKey('Name')).toBe('name');
    expect(normalizeFieldKey('Variants[0].Price')).toBe('variants.0.price');
  });
  it('gán lỗi theo trường, trả undefined khi gán hết', () => {
    const setError = vi.fn();
    const err = new ApiError({ title: 'Dữ liệu không hợp lệ', status: 400, errors: { Name: ['Bắt buộc', 'Quá dài'] } });
    expect(applyFieldErrors(err, setError)).toBeUndefined();
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'Bắt buộc Quá dài' });
  });
  it('409 trùng → lỗi ở trường `field`', () => {
    const setError = vi.fn();
    const err = new ApiError({ title: 'Trùng', status: 409, field: 'slug', detail: 'Slug đã tồn tại' });
    expect(applyFieldErrors(err, setError)).toBeUndefined();
    expect(setError).toHaveBeenCalledWith('slug', { type: 'server', message: 'Slug đã tồn tại' });
  });
  it('trường lạ → trả thông báo chung', () => {
    const setError = vi.fn();
    const err = new ApiError({ title: 'Lỗi', status: 400, errors: { Hidden: ['x'] } });
    expect(applyFieldErrors(err, setError, ['name'])).toBe('Lỗi');
    expect(setError).not.toHaveBeenCalled();
  });
  it('không phải ApiError → undefined', () => {
    expect(applyFieldErrors(new Error('x'), vi.fn())).toBeUndefined();
  });
});