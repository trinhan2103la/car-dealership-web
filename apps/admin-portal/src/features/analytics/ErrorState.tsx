import { Button } from '@car-dealership/ui/components/button';
import { ApiError } from '@/lib/api-error';
import { errorMessage } from '@/lib/api/problem';
import { DashboardTimeoutError } from './useDashboard';

export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/**
 * Trạng thái lỗi dashboard (Req 20.2, 20.14): không hiện giá trị đo đạc hay 0.
 * 403 → không có quyền (không có nút thử lại); lỗi khác hoặc quá 10 giây → nút "Thử lại".
 */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (isForbidden(error)) {
    return (
      <div role="alert" className="rounded-xl border bg-card p-6 text-center">
        <p className="font-semibold">Bạn không có quyền xem dashboard này.</p>
        <p className="mt-1 text-muted-foreground">Liên hệ quản trị viên để được cấp quyền Analytics.View.</p>
      </div>
    );
  }
  const message =
    error instanceof DashboardTimeoutError
      ? 'Máy chủ phản hồi quá 10 giây. Chưa có số liệu để hiển thị.'
      : `${errorMessage(error)} Chưa có số liệu để hiển thị.`;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-card p-6">
      <span>{message}</span>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        Thử lại
      </Button>
    </div>
  );
}
