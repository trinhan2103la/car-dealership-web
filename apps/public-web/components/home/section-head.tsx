import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

/** Đầu mỗi khu của trang chủ: tiêu đề h2, mô tả ngắn và (tuỳ chọn) link "xem tất cả". */
export function SectionHead({
  id,
  title,
  description,
  href,
  linkLabel,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
      </div>
      {href && linkLabel ? (
        <Link
          href={href}
          className="inline-flex min-h-10 items-center gap-1 rounded-sm text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

/** Khung chờ cho Suspense: giữ chiều cao để trang không nhảy khi dữ liệu về (BFF cold start). */
export function SectionSkeleton({ rows = 1, className = 'h-64' }: { rows?: number; className?: string }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-hidden="true">
      <div className="mb-6 h-8 w-56 animate-pulse rounded-md bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: rows * 4 }, (_, i) => (
          <div key={i} className={`animate-pulse rounded-2xl bg-muted ${className}`} />
        ))}
      </div>
    </div>
  );
}