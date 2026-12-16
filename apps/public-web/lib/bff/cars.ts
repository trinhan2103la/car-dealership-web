import 'server-only';
import { cache } from 'react';
import { bffGetResult } from '@/lib/bff/public-fetch';
import { toBffQuery, type FilterState } from '@/lib/filters-url';
import {
  parseCarLookup,
  parsePublicCarList,
  parseSitemap,
  type CarLookup,
  type PublicCarList,
  type SitemapEntry,
} from '@/lib/public-catalog';

export type CarListResult =
  | { status: 'ok'; list: PublicCarList }
  /** Tham số URL không hợp lệ (BFF 400): giao diện đề nghị "Đặt lại bộ lọc". */
  | { status: 'invalid' }
  /** Lỗi kết nối hoặc quá 10 s: giao diện đề nghị "Thử lại". */
  | { status: 'error' };

/** Danh sách xe theo bộ lọc. Cache 60 s + tag `catalog` (BFF revalidate tag này khi admin sửa danh mục, ADR-010). */
export const getCarList = cache(async (query: string): Promise<CarListResult> => {
  const result = await bffGetResult(`/api/public/cars?${query}`, { tags: ['catalog'] });
  if (result.status === 'ok') {
    const list = parsePublicCarList(result.data);
    return list ? { status: 'ok', list } : { status: 'error' };
  }
  return result.status === 'invalid' ? { status: 'invalid' } : { status: 'error' };
});

export const getCarListFor = (state: FilterState) => getCarList(toBffQuery(state));

export type CarDetailResult = CarLookup | { kind: 'not-found' } | { kind: 'error' };

/** Chi tiết xe theo Slug. `redirect` khi một Slug là Slug cũ. `cache()` để `generateMetadata` và trang dùng chung một lần gọi. */
export const getCarDetail = cache(async (brandSlug: string, modelSlug: string): Promise<CarDetailResult> => {
  const result = await bffGetResult(
    `/api/public/cars/${encodeURIComponent(brandSlug)}/${encodeURIComponent(modelSlug)}`,
    { tags: ['catalog'] },
  );
  if (result.status === 'not-found' || result.status === 'invalid') {
    return { kind: 'not-found' };
  }
  if (result.status === 'ok') {
    return parseCarLookup(result.data) ?? { kind: 'error' };
  }
  return { kind: 'error' };
});

/** Đường dẫn các CarModel Published cho sitemap. Lỗi thì `[]`. */
export const getSitemapEntries = cache(async (): Promise<SitemapEntry[]> => {
  const result = await bffGetResult('/api/public/sitemap', { tags: ['catalog'] });
  return result.status === 'ok' ? parseSitemap(result.data) : [];
});