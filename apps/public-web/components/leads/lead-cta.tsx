import Link from 'next/link';
import { Button } from '@car-dealership/ui/components/button';
import { leadsEnabled } from '@/lib/features';

/**
 * Nút tư vấn / lái thử / liên hệ showroom (Req 3.7, 4.7). Khi `FEATURE_LEADS=false` chỉ còn nhãn tĩnh "Sắp ra mắt":
 * không phải link hay button nên không focus được, và không có route form Lead. Khi bật (P6) dẫn tới `/lien-he`
 * cho tới khi có form.
 */
export function LeadCta({
  label,
  variant = 'default',
  size = 'default',
  className,
  enabled = leadsEnabled(),
}: {
  label: string;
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
    <Button asChild variant={variant} size={size} className={className}>
      <Link href="/lien-he">{label}</Link>
    </Button>
  );
}