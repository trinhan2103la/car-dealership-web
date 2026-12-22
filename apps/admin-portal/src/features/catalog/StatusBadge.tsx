import { cn } from '@car-dealership/ui/lib/utils';
import type { BrandStatus, CatalogStatus } from './types';

const LABEL: Record<string, string> = {
  Draft: 'Nháp',
  Published: 'Đã xuất bản',
  Hidden: 'Đã ẩn',
  Archived: 'Lưu trữ',
  Active: 'Hoạt động',
  Inactive: 'Ngừng hoạt động',
};

/** Màu theo thiết kế: xanh lá = đang hiển thị, hổ phách = tạm ẩn, xám = nháp/ngừng. */
const TONE: Record<string, string> = {
  Published: 'bg-green-100 text-green-700',
  Active: 'bg-green-100 text-green-700',
  Hidden: 'bg-amber-100 text-amber-700',
  Draft: 'bg-slate-200 text-slate-700',
  Inactive: 'bg-slate-200 text-slate-700',
  Archived: 'bg-slate-200 text-slate-700',
};

export function StatusBadge({ status }: { status: CatalogStatus | BrandStatus | string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5',
        TONE[status] ?? 'bg-slate-200 text-slate-700',
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {LABEL[status] ?? status}
    </span>
  );
}