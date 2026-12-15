import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, SearchX } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import { SiteChrome } from '@/components/layout/site-chrome';

export const metadata: Metadata = {
  title: 'Không tìm thấy trang',
  robots: { index: false },
};

/** 404 toàn site. Nằm ngoài `(site)` nên tự gắn header/footer qua {@link SiteChrome}. */
export default function NotFound() {
  return (
    <SiteChrome>
      <section className="mx-auto flex min-h-[60dvh] max-w-xl flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
          <SearchX aria-hidden="true" className="size-7" />
        </span>
        <p className="text-sm font-semibold tracking-widest text-primary">404</p>
        <h1 className="text-2xl font-bold tracking-tight">Không tìm thấy trang</h1>
        <p className="text-muted-foreground">
          Trang bạn tìm có thể đã đổi địa chỉ hoặc không còn. Xem các mẫu xe đang bán nhé.
        </p>
        <Button asChild size="lg">
          <Link href="/xe">
            Xem danh sách xe
            <ArrowRight />
          </Link>
        </Button>
      </section>
    </SiteChrome>
  );
}
