import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import { CarListBrowser } from '@/components/cars/car-list-browser';
import { getPublicBrands } from '@/lib/bff/brands';
import { getCarListFor } from '@/lib/bff/cars';
import { activeFilterCount, parseFilters, toBffQuery } from '@/lib/filters-url';
import { carListKey } from '@/lib/queries/car-list';
import { imageBaseUrl } from '@/lib/server-env';
import { absoluteUrl } from '@/lib/site-url';

/** Mọi biến thể bộ lọc dùng chung một canonical `/xe`; trang đã lọc hoặc phân trang không đưa vào chỉ mục (tránh trùng lặp). */
export async function generateMetadata({ searchParams }: PageProps<'/xe'>): Promise<Metadata> {
  const state = parseFilters(await searchParams);
  const plain = activeFilterCount(state) === 0 && state.page === 1 && state.sort === 'newest';
  return {
    title: 'Mẫu xe',
    description: 'Danh sách mẫu xe với giá tham khảo. Lọc theo thương hiệu, kiểu thân xe, nhiên liệu, hộp số, số chỗ và khoảng giá.',
    alternates: { canonical: absoluteUrl('/xe') },
    robots: plain ? undefined : { index: false, follow: true },
  };
}

/**
 * Danh sách xe (Req 2). Lần tải đầu render ở server cho SEO và hiện ngay: đọc `searchParams`, gọi BFF (cache 60 s +
 * tag `catalog`), đặt kết quả vào cache TanStack Query rồi truyền xuống bằng `HydrationBoundary`. Sau đó mọi thay đổi
 * lọc/sắp xếp/trang chạy ở client (`CarListBrowser`), không render lại trang ở server.
 *
 * BFF lỗi lúc render server thì không đặt gì vào cache: client tự gọi lại (có retry) và hiện "Đang tải…" thay vì lỗi ngay,
 * vì lỗi thường do BFF đang cold start. Tham số sai (400) cũng để client gọi lại và hiện "Đặt lại bộ lọc".
 */
export default async function CarListPage({ searchParams }: PageProps<'/xe'>) {
  const state = parseFilters(await searchParams);
  const [result, brands] = await Promise.all([getCarListFor(state), getPublicBrands()]);
  const queryClient = new QueryClient();
  if (result.status === 'ok') {
    queryClient.setQueryData(carListKey(toBffQuery(state)), result.list);
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="rounded-sm hover:text-foreground">
          Trang chủ
        </Link>
        <ChevronRight aria-hidden="true" className="size-4" />
        <span aria-current="page" className="text-foreground">
          Mẫu xe
        </span>
      </nav>

      <h1 className="mt-4 text-3xl font-bold tracking-tight">Mẫu xe</h1>

      <HydrationBoundary state={dehydrate(queryClient)}>
        <CarListBrowser brands={brands.map((b) => ({ slug: b.slug, name: b.name }))} imageBase={imageBaseUrl()} />
      </HydrationBoundary>
    </div>
  );
}