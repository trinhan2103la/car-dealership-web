/**
 * Trạng thái bộ lọc danh sách xe ↔ query string của `/xe` (Req 2.14–2.16). Hàm thuần, dùng chung cho Server Component
 * (đọc `searchParams`) và Client Component (cập nhật URL). Tham số sai bị bỏ về mặc định; mảng được sắp xếp và bỏ trùng để
 * một trạng thái luôn có đúng một URL.
 */
export const SORT_KEYS = ['newest', 'price_asc', 'price_desc', 'name_asc'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  newest: 'Mới nhất',
  price_asc: 'Giá tăng dần',
  price_desc: 'Giá giảm dần',
  name_asc: 'Tên A–Z',
};

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 48;
const MAX_KEYWORD = 100;
const MAX_VALUE_LENGTH = 100;
const MAX_VALUES = 20;

export interface FilterState {
  q: string;
  brand: string[];
  bodyType: string[];
  fuel: string[];
  transmission: string[];
  seats: number[];
  priceMin?: number;
  priceMax?: number;
  sort: SortKey;
  page: number;
  pageSize: number;
}

export const DEFAULT_FILTERS: FilterState = {
  q: '',
  brand: [],
  bodyType: [],
  fuel: [],
  transmission: [],
  seats: [],
  sort: 'newest',
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
};

export type RawSearchParams = Record<string, string | string[] | undefined> | URLSearchParams;

function all(source: RawSearchParams, key: string): string[] {
  if (source instanceof URLSearchParams) {
    return source.getAll(key);
  }
  const value = source[key];
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

function words(source: RawSearchParams, key: string): string[] {
  const cleaned = all(source, key)
    .map((v) => v.trim())
    .filter((v) => v !== '' && v.length <= MAX_VALUE_LENGTH);
  return [...new Set(cleaned)].sort((a, b) => a.localeCompare(b, 'vi')).slice(0, MAX_VALUES);
}

function integer(source: RawSearchParams, key: string): number | undefined {
  const raw = all(source, key)[0]?.trim();
  return raw !== undefined && /^\d{1,15}$/.test(raw) ? Number(raw) : undefined;
}

export function parseFilters(source: RawSearchParams): FilterState {
  const sort = all(source, 'sort')[0]?.trim();
  const page = integer(source, 'page');
  const size = integer(source, 'size');
  const seats = all(source, 'seats')
    .map((v) => v.trim())
    .filter((v) => /^\d{1,2}$/.test(v))
    .map(Number)
    .filter((n) => n >= 1);
  return {
    q: (all(source, 'q')[0] ?? '').trim().slice(0, MAX_KEYWORD),
    brand: words(source, 'brand'),
    bodyType: words(source, 'body'),
    fuel: words(source, 'fuel'),
    transmission: words(source, 'gear'),
    seats: [...new Set(seats)].sort((a, b) => a - b).slice(0, MAX_VALUES),
    priceMin: integer(source, 'min'),
    priceMax: integer(source, 'max'),
    sort: (SORT_KEYS as readonly string[]).includes(sort ?? '') ? (sort as SortKey) : 'newest',
    page: page !== undefined && page >= 1 ? page : 1,
    pageSize: size !== undefined && size >= 1 && size <= MAX_PAGE_SIZE ? size : DEFAULT_PAGE_SIZE,
  };
}

/** Query string ổn định (thứ tự khóa cố định), bỏ giá trị mặc định; không có `?` đầu. Trạng thái mặc định → chuỗi rỗng. */
export function serializeFilters(state: FilterState): string {
  const params = new URLSearchParams();
  if (state.q !== '') params.set('q', state.q);
  for (const v of state.brand) params.append('brand', v);
  for (const v of state.bodyType) params.append('body', v);
  for (const v of state.fuel) params.append('fuel', v);
  for (const v of state.transmission) params.append('gear', v);
  for (const v of state.seats) params.append('seats', String(v));
  if (state.priceMin !== undefined) params.set('min', String(state.priceMin));
  if (state.priceMax !== undefined) params.set('max', String(state.priceMax));
  if (state.sort !== 'newest') params.set('sort', state.sort);
  if (state.pageSize !== DEFAULT_PAGE_SIZE) params.set('size', String(state.pageSize));
  if (state.page !== 1) params.set('page', String(state.page));
  return params.toString();
}

/** Đổi từ khóa, bộ lọc hoặc sắp xếp thì về trang 1 (Req 2.15); chỉ giữ `page` khi patch tự đặt `page`. */
export function withChange(state: FilterState, patch: Partial<FilterState>): FilterState {
  return { ...state, ...patch, page: patch.page ?? 1 };
}

/** `/xe` hoặc `/xe?...` */
export function carListHref(state: FilterState): string {
  const query = serializeFilters(state);
  return query === '' ? '/xe' : `/xe?${query}`;
}

/** Query gửi tới BFF `/api/public/cars` (luôn kèm page và pageSize để kết quả không phụ thuộc mặc định của Core). */
export function toBffQuery(state: FilterState): string {
  const params = new URLSearchParams();
  if (state.q !== '') params.set('q', state.q);
  for (const v of state.brand) params.append('brand', v);
  for (const v of state.bodyType) params.append('bodyType', v);
  for (const v of state.fuel) params.append('fuel', v);
  for (const v of state.transmission) params.append('transmission', v);
  for (const v of state.seats) params.append('seats', String(v));
  if (state.priceMin !== undefined) params.set('minPrice', String(state.priceMin));
  if (state.priceMax !== undefined) params.set('maxPrice', String(state.priceMax));
  params.set('sort', state.sort);
  params.set('page', String(state.page));
  params.set('pageSize', String(state.pageSize));
  return params.toString();
}

/** Số tiêu chí đang bật (không tính sắp xếp và trang). */
export function activeFilterCount(state: FilterState): number {
  return (
    (state.q !== '' ? 1 : 0) +
    state.brand.length +
    state.bodyType.length +
    state.fuel.length +
    state.transmission.length +
    state.seats.length +
    (state.priceMin !== undefined ? 1 : 0) +
    (state.priceMax !== undefined ? 1 : 0)
  );
}