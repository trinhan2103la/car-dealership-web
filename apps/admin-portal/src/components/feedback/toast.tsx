import { toast, Toaster } from 'sonner';
import { errorMessage } from '@/lib/api/problem';

/** Toast thành công tự đóng sau ≥ 3 s; toast lỗi ở lại tới khi người dùng đóng (Req 26.4). */
export const SUCCESS_TOAST_MS = 4000;

export function notifySuccess(message: string) {
  toast.success(message, { duration: SUCCESS_TOAST_MS });
}

export function notifyError(error: unknown, fallback?: string) {
  toast.error(fallback ?? errorMessage(error), { duration: Infinity, closeButton: true });
}

export function AppToaster() {
  return <Toaster position="top-right" closeButton />;
}