import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { CarCard } from '@/components/catalog/car-card';
import { ActiveChips } from '@/components/cars/active-chips';
import { FilterPanel, MobileFilters, SearchBox, SortSelect } from '@/components/cars/filters';
import { EmptyState, ErrorState, PageOutOfRange } from '@/components/cars/list-states';
import { Pagination } from '@/components/cars/pagination';
import { getPublicBrands } from '@/lib/bff/brands';
import { getCarListFor } from '@/lib/bff/cars';
import { activeFilterCount, parseFilters } from '@/lib/filters-url';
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
 * Danh sách xe (Req 2). Trạng thái bộ lọc nằm hoàn toàn trên URL: Server Component đọc `searchParams`, gọi BFF, render;
 * các component client chỉ tính URL mới bằng `withChange` rồi `router.replace`.
 */
export default async function CarListPage({ searchParams }: PageProps<'/xe'>) {
  const state = parseFilters(await searchParams);
  const [result, brands] = await Promise.all([getCarListFor(state), getPublicBrands()]);
  const brandOptions = brands.map((b) => ({ slug: b.slug, name: b.name }));
  const brandNames = Object.fromEntries(brands.map((b) => [b.slug, b.name]));
  const list = result.status === 'ok' ? result.list : undefined;
  const hasFilters = activeFilterCount(state) > 0;
  const imageBase = imageBaseUrl();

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

      <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_1fr]">
        <aside aria-label="Bộ lọc" className="hidden lg:block">
          <div className="sticky top-20 rounded-xl border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Bộ lọc</h2>
              {hasFilters ? (
                <Link href="/xe" className="text-sm font-medium text-primary hover:underline">
                  Xóa tất cả
                </Link>
              ) : null}
            </div>
            <FilterPanel brands={brandOptions} state={state} idPrefix="d" />
          </div>
        </aside>

        <section aria-label="Kết quả" className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <SearchBox state={state} />
            <MobileFilters brands={brandOptions} state={state} totalItems={list?.totalItems} />
            <SortSelect state={state} />
          </div>
          <div className="mt-3">
            <ActiveChips state={state} brandNames={brandNames} />
          </div>

          {result.status !== 'ok' ? (
            <div className="mt-6">
              <ErrorState kind={result.status} />
            </div>
          ) : list && list.items.length > 0 ? (
            <>
              <p role="status" aria-live="polite" className="mt-4 mb-4 text-sm text-muted-foreground">
                <b className="text-foreground tabular-nums">{list.totalItems}</b> mẫu xe phù hợp · Trang {list.page}/{list.totalPages}
              </p>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.items.map((car) => (
                  <li key={car.id} className="flex">
                    <CarCard car={car} imageBase={imageBase} />
                  </li>
                ))}
              </ul>
              <Pagination state={state} totalPages={list.totalPages} />
            </>
          ) : (
            <div className="mt-6">
              {list && list.totalItems > 0 && state.page > 1 ? (
                <PageOutOfRange state={state} totalPages={list.totalPages} />
              ) : (
                <EmptyState hasFilters={hasFilters} />
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}