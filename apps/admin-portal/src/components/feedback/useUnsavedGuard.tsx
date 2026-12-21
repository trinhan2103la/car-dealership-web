import { useBlocker } from '@tanstack/react-router';
import { ConfirmDialog } from './ConfirmDialog';

/**
 * Cảnh báo khi rời trang lúc form còn thay đổi chưa lưu: điều hướng trong app → hộp thoại xác nhận; đóng tab/F5 →
 * hộp thoại của trình duyệt (`beforeunload`). Render `element` ở đâu đó trong cây.
 */
export function useUnsavedGuard(dirty: boolean) {
  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: () => dirty,
    withResolver: true,
  });
  const element = (
    <ConfirmDialog
      open={blocker.status === 'blocked'}
      onOpenChange={(open) => !open && blocker.status === 'blocked' && blocker.reset()}
      title="Rời trang?"
      entityName="Thay đổi chưa lưu"
      consequence="Nếu rời trang, các thay đổi bạn vừa nhập sẽ mất."
      confirmLabel="Rời trang"
      destructive
      onConfirm={() => blocker.status === 'blocked' && blocker.proceed()}
    />
  );
  return { element, blocked: blocker.status === 'blocked' };
}