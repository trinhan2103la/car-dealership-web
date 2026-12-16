import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { carListHref, withChange, type FilterState } from '@/lib/filters-url';

/** Dãy trang gọn: 1 … (hiện tại ±1) … cuối. */
export function pageWindow(current: number, total: number): (number | 'gap')[] {
  const pages = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('gap');
    result.push(p);
  });
  return result;
}

const item =
  'inline-flex size-10 items-center justify-center rounded-md border text-sm font-medium tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** Phân trang bằng link (giữ nguyên bộ lọc, sắp xếp), không cần JS. */
export function Pagination({ state, totalPages }: { state: FilterState; totalPages: number }) {
  if (totalPages <= 1) {
    return null;
  }
  const href = (page: number) => carListHref(withChange(state, { page }));
  const current = state.page;
  return (
    <nav aria-label="Phân trang" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {current > 1 ? (
        <Link href={href(current - 1)} className={`${item} bg-background hover:bg-accent`} aria-label="Trang trước">
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span className={`${item} opacity-40`} aria-disabled="true">
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span className="sr-only">Trang trước</span>
        </span>
      )}
      {pageWindow(current, totalPages).map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-muted-foreground">
            …
          </span>
        ) : p === current ? (
          <span key={p} aria-current="page" className={`${item} border-primary bg-primary text-primary-foreground`}>
            {p}
          </span>
        ) : (
          <Link key={p} href={href(p)} className={`${item} bg-background hover:bg-accent`} aria-label={`Trang ${p}`}>
            {p}
          </Link>
        ),
      )}
      {current < totalPages ? (
        <Link href={href(current + 1)} className={`${item} bg-background hover:bg-accent`} aria-label="Trang sau">
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span className={`${item} opacity-40`} aria-disabled="true">
          <ChevronRight aria-hidden="true" className="size-4" />
          <span className="sr-only">Trang sau</span>
        </span>
      )}
    </nav>
  );
}