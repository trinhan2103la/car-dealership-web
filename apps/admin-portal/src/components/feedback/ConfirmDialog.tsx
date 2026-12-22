import { Button } from '@car-dealership/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@car-dealership/ui/components/dialog';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Hành động, ví dụ "Ngừng hoạt động hãng xe". */
  title: string;
  /** Tên thực thể bị tác động, hiện đậm để người dùng biết đang xác nhận cái gì. */
  entityName: string;
  /** Hậu quả cụ thể của hành động. */
  consequence: string;
  confirmLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
}

/** Esc, nút Hủy hoặc bấm ra ngoài chỉ đóng hộp thoại, không gọi `onConfirm` (không gửi request). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  entityName,
  consequence,
  confirmLabel = 'Xác nhận',
  destructive,
  pending,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            <strong className="text-foreground">{entityName}</strong>: {consequence}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Hủy
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? 'Đang xử lý…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}