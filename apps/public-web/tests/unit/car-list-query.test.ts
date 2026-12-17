import { afterEach, vi } from 'vitest';
import { CarListError, carListKey, carListQueryOptions, fetchCarList } from '@/lib/queries/car-list';
import { parseFilters, toBffQuery } from '@/lib/filters-url';
import { makeQueryClient } from '@/lib/query/query-client';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const LIST = {
  items: [{ id: '1', brandName: 'Toyota', brandSlug: 'toyota', name: 'Vios', slug: 'vios' }],
  totalItems: 1,
  totalPages: 1,
  page: 1,
  pageSize: 12,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchCarList: gọi /api/public/cars cùng origin (rewrite sang BFF)', () => {
  it('200 → danh sách đã parse; URL đúng query gửi BFF', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, LIST));
    vi.stubGlobal('fetch', fetchMock);
    const list = await fetchCarList('sort=newest&page=1&pageSize=12');
    expect(list.items[0].slug).toBe('vios');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/public/cars?sort=newest&page=1&pageSize=12');
  });

  it('400 → CarListError invalid, không thử lại; 5xx/mạng/body sai → error, được thử lại', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(400, { title: 'x' })));
    const invalid = await fetchCarList('page=abc').catch((e: unknown) => e);
    expect(invalid).toBeInstanceOf(CarListError);
    expect(invalid).toMatchObject({ kind: 'invalid', retryable: false });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(503, {})));
    await expect(fetchCarList('a=1')).rejects.toMatchObject({ kind: 'error', retryable: true });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(fetchCarList('a=1')).rejects.toMatchObject({ kind: 'error' });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, 'not-a-list')));
    await expect(fetchCarList('a=1')).rejects.toMatchObject({ kind: 'error' });
  });

  it('khóa cache của client trùng khóa server dùng để prefetch', () => {
    const state = parseFilters({ brand: 'honda', page: '2' });
    expect(carListQueryOptions(state).queryKey).toEqual(carListKey(toBffQuery(state)));
  });
});

describe('makeQueryClient: mặc định chung', () => {
  it('không thử lại lỗi retryable=false; lỗi khác thử lại tối đa 2 lần', () => {
    const retry = makeQueryClient().getDefaultOptions().queries?.retry as (n: number, e: unknown) => boolean;
    expect(retry(0, new CarListError('invalid'))).toBe(false);
    expect(retry(0, new CarListError('error'))).toBe(true);
    expect(retry(1, new Error('x'))).toBe(true);
    expect(retry(2, new Error('x'))).toBe(false);
  });
});