import { leadsEnabled } from '@/lib/features';
import type { LeadKind } from '@/lib/leads/lead-schema';
import { LeadDialogButton } from './lead-dialog';
/**
 * Nút tư vấn / lái thử / liên hệ showroom (Req 3.7, 4.7, 5). Khi `FEATURE_LEADS=false` chỉ còn nhãn tĩnh "Sắp ra mắt":
 * không phải link hay button nên không focus được. Khi bật: nút mở hộp thoại form Lead đúng loại, chọn sẵn mẫu xe/showroom.
 */
export function LeadCta({
  label,
  kind = 'consultation',
  car,
  showroomId,
  variant = 'default',
  size = 'default',
  className,
  enabled = leadsEnabled(),
}: {
  label: string;
  kind?: LeadKind;
  /** Mẫu xe chọn sẵn (trang chi tiết xe). */
  car?: { id: string; name: string };
  /** Showroom chọn sẵn (thẻ showroom). */
  showroomId?: string;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
  /** Mặc định đọc từ cờ build; truyền vào để test. */
  enabled?: boolean;
}) {
  if (!enabled) {
    return (
      <span
        className={`inline-flex min-h-9 items-center justify-center rounded-md border border-dashed px-4 text-sm text-muted-foreground ${className ?? ''}`}
      >
        {label} · Sắp ra mắt
      </span>
    );
  }
  return (
    <LeadDialogButton
      label={label}
      kind={kind}
      car={car}
      showroomId={showroomId}
      variant={variant}
      size={size}
      className={className}
    />
  );
}
