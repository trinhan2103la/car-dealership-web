'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { CarCard } from '@/components/catalog/car-card';
import { ActiveChips } from '@/components/cars/active-chips';
import { FilterPanel, MobileFilters, SearchBox, SortSelect, type BrandOption } from '@/components/cars/filters';
import { EmptyState, ErrorState, PageOutOfRange, ResultsLoading } from '@/components/cars/list-states';
import { Pagination } from '@/components/cars/pagination';
import { UrlLink } from '@/components/navigation/url-link';
import { activeFilterCount, parseFilters, type FilterState } from '@/lib/filters-url';
import { CarListError, carListQueryOptions } from '@/lib/queries/car-list';

/**
 * Phần tương tác của `/xe` (Req 2). URL là nguồn sự thật duy nhất: đọc `useSearchParams` → `parseFilters`, cùng hàm mà
 * Server Component dùng nên HTML server và lần render hydrate khớp nhau. Đổi lọc/sắp xếp/trang chỉ đổi URL bằng History
 * API; TanStack Query lấy dữ liệu theo khóa của URL đó:
 * - lần đầu: dữ liệu server đã prefetch (HydrationBoundary ở `page.tsx`), không gọi lại;
 * - đổi bộ lọc: giữ kết quả cũ (mờ đi) tới khi có kết quả mới, không nháy trang trắng;
 * - quay lại bộ lọc đã xem trong 60 s: hiện ngay từ cache.
 */
export function CarListBrowser({ brands, imageBase }: { brands: readonly BrandOption[]; imageBase: string | null }) {
  const searchParams = useSearchParams();
  const state = useMemo(() => parseFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const queryClient = useQueryClient();
  const query = useQuery({ ...carListQueryOptions(state), placeholderData: keepPreviousData });

  const brandNames = useMemo(() => Object.fromEntries(brands.map((b) => [b.slug, b.name])), [brands]);
  const hasFilters = activeFilterCount(state) > 0;
  const list = query.data;
  const updating = query.isPlaceholderData && query.isFetching;
  const prefetch = (next: FilterState) => void queryClient.prefetchQuery(carListQueryOptions(next));

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside aria-label="Bộ lọc" className="hidden lg:block">
        <div className="sticky top-20 rounded-xl border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Bộ lọc</h2>
            {hasFilters ? (
              <UrlLink href="/xe" mode="replace" className="text-sm font-medium text-primary hover:underline">
                Xóa tất cả
              </UrlLink>
            ) : null}
          </div>
          <FilterPanel brands={brands} state={state} idPrefix="d" />
        </div>
      </aside>

      <section aria-label="Kết quả" aria-busy={query.isFetching} className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox state={state} />
          <MobileFilters brands={brands} state={state} totalItems={list?.totalItems} />
          <SortSelect state={state} />
        </div>
        <div className="mt-3">
          <ActiveChips state={state} brandNames={brandNames} />
        </div>

        {query.isError && !list ? (
          <div className="mt-6">
            <ErrorState
              kind={query.error instanceof CarListError ? query.error.kind : 'error'}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : !list ? (
          <ResultsLoading />
        ) : list.items.length > 0 ? (
          <div className={updating ? 'opacity-60 transition-opacity motion-reduce:transition-none' : undefined}>
            <p role="status" aria-live="polite" className="mt-4 mb-4 text-sm text-muted-foreground">
              {updating ? (
                'Đang cập nhật kết quả…'
              ) : (
                <>
                  <b className="text-foreground tabular-nums">{list.totalItems}</b> mẫu xe phù hợp · Trang {list.page}/
                  {list.totalPages}
                </>
              )}
            </p>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.items.map((car) => (
                <li key={car.id} className="flex">
                  <CarCard car={car} imageBase={imageBase} />
                </li>
              ))}
            </ul>
            <Pagination state={state} totalPages={list.totalPages} onPrefetch={prefetch} />
          </div>
        ) : (
          <div className="mt-6">
            {list.totalItems > 0 && state.page > 1 ? (
              <PageOutOfRange state={state} totalPages={list.totalPages} />
            ) : (
              <EmptyState hasFilters={hasFilters} />
            )}
          </div>
        )}
      </section>
    </div>
  );
}