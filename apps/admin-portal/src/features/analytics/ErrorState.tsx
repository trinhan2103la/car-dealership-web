import { Button } from '@car-dealership/ui/components/button';
import { ApiError } from '@/lib/api-error';
import { errorMessage } from '@/lib/api/problem';
import { DashboardTimeoutError } from './useDashboard';

export function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/**
 * Trang thai loi cua dashboard (Req 20.2, 20.14): khong hien gia tri do dang hay 0. 403 -> khong co quyen (khong co
 * nut thu lai vi thu lai khong giup); loi khac va qua 10 giay -> nut "Thu lai".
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
