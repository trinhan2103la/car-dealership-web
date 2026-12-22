import { apiFetch } from '../api';

export { ApiError, apiFetch, type ApiFetchOptions } from '../api';

/**
 * Admin_Portal xác thực bằng access token Bearer trong bộ nhớ (xem `auth-client.ts`) nên request ghi không cần CSRF
 * token: trình duyệt không tự gắn Bearer vào request chéo trang. Refresh/logout (cookie) được BFF bảo vệ bằng
 * `OriginGuard`. `credentials: 'same-origin'` do `apiFetch` đặt.
 */
const json = (body: unknown) => (body === undefined ? undefined : JSON.stringify(body));

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => apiFetch<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'POST', body: json(body) }),
  put: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'PUT', body: json(body) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
};

/** Ghép query string, bỏ giá trị `undefined`, `null` và chuỗi rỗng. */
export function withQuery(path: string, query: Record<string, string | number | boolean | undefined | null>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}