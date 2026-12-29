import { toast, Toaster } from 'sonner';
import { errorMessage } from '@/lib/api/problem';

/** Toast tự đóng: thành công sau 4 s, lỗi sau 8 s (đủ thời gian đọc); rê chuột vào thì dừng đếm, có nút đóng. */
export const SUCCESS_TOAST_MS = 4000;
export const ERROR_TOAST_MS = 8000;

export function notifySuccess(message: string) {
  toast.success(message, { duration: SUCCESS_TOAST_MS });
}

export function notifyError(error: unknown, fallback?: string) {
  toast.error(fallback ?? errorMessage(error), { duration: ERROR_TOAST_MS, closeButton: true });
}

export function AppToaster() {
  return <Toaster position="top-right" closeButton />;
}