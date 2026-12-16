'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCw, TriangleAlert } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';

interface ErrorPageProps {
  error: unknown;
  /** Next 16: render lại segment (thay `reset` cũ). */
  retry: () => void;
}

/**
 * Lỗi không lường trước trong một trang. Không hiện `error.message` (có thể lộ chi tiết nội bộ);
 * chỉ log ở console trình duyệt, server đã log bản đầy đủ.
 */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section
      role="alert"
      className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-center justify-center gap-4 px-4 py-16 text-center"
    >
      <span className="grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert aria-hidden="true" className="size-7" />
      </span>
      <h1 className="text-2xl font-bold tracking-tight">Đã có lỗi xảy ra</h1>
      <p className="text-muted-foreground">Trang chưa tải được. Bạn thử lại sau ít giây nhé.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => retry()}>
          <RotateCw />
          Thử lại
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Về trang chủ</Link>
        </Button>
      </div>
    </section>
  );
}
