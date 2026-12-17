import { queryOptions } from '@tanstack/react-query';
import { toBffQuery, type FilterState } from '@/lib/filters-url';
import { parsePublicCarList, type PublicCarList } from '@/lib/public-catalog';

/** Quá thời gian này (BFF đang cold start) thì coi là lỗi kết nối; `retry` mặc định thử lại tối đa 2 lần. */
export const CAR_LIST_CLIENT_TIMEOUT_MS = 20_000;

/**
 * Lỗi lấy danh sách xe ở client. `invalid`: BFF trả 400 (tham số URL sai), thử lại vô ích nên `retryable = false`;
 * `error`: mạng, timeout, 5xx hoặc body không đúng dạng.
 */
export class CarListError extends Error {
  readonly kind: 'invalid' | 'error';
  readonly retryable: boolean;

  constructor(kind: 'invalid' | 'error') {
    super(kind === 'invalid' ? 'Tham số danh sách xe không hợp lệ' : 'Không tải được danh sách xe');
    this.name = 'CarListError';
    this.kind = kind;
    this.retryable = kind === 'error';
  }
}

/** Khóa cache theo đúng query gửi BFF: server (prefetch) và client dùng chung hàm này nên khớp nhau. */
export const carListKey = (bffQuery: string) => ['cars', 'list', bffQuery] as const;

function withTimeout(signal: AbortSignal | undefined): AbortSignal {
  const timeout = AbortSignal.timeout(CAR_LIST_CLIENT_TIMEOUT_MS);
  return signal && typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : (signal ?? timeout);
}

/**
 * Gọi `/api/public/cars` cùng origin: `next.config.ts` rewrite `/api/*` sang BFF, nên không có CORS và không lộ URL BFF.
 * Chỉ chạy ở trình duyệt; lần render đầu dùng dữ liệu server đã lấy (HydrationBoundary).
 */
export async function fetchCarList(bffQuery: string, signal?: AbortSignal): Promise<PublicCarList> {
  let response: Response;
  try {
    response = await fetch(`/api/public/cars?${bffQuery}`, {
      signal: withTimeout(signal),
      headers: { accept: 'application/json' },
    });
  } catch (error) {
    // Hủy do đổi bộ lọc (TanStack tự hủy query cũ): ném nguyên lỗi để TanStack bỏ qua, không hiện lỗi.
    if (signal?.aborted) {
      throw error;
    }
    throw new CarListError('error');
  }
  if (response.status === 400) {
    throw new CarListError('invalid');
  }
  if (!response.ok) {
    throw new CarListError('error');
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new CarListError('error');
  }
  const list = parsePublicCarList(body);
  if (!list) {
    throw new CarListError('error');
  }
  return list;
}

export function carListQueryOptions(state: FilterState) {
  const bffQuery = toBffQuery(state);
  return queryOptions({
    queryKey: carListKey(bffQuery),
    queryFn: ({ signal }) => fetchCarList(bffQuery, signal),
  });
}