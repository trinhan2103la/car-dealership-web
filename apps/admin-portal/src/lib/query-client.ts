import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-error';

/** 408 (timeout) và 429 (quá tải, có Retry-After) là lỗi tạm thời; 4xx khác gọi lại vẫn ra cùng kết quả. */
const TRANSIENT_4XX = new Set([408, 429]);

/**
 * Thử lại tối đa 2 lần cho lỗi mạng (`status` 0), 5xx, 408 và 429. Không thử lại 4xx khác (400 validation, 401 phiên hết,
 * 403 thiếu quyền, 404, 409 xung đột): lặp lại chỉ làm chậm thông báo lỗi và gọi thừa Core_API.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) {
    return false;
  }
  if (error instanceof ApiError) {
    const { status } = error;
    return status === 0 || status >= 500 || TRANSIENT_4XX.has(status);
  }
  return true;
}

/** 429 có Retry-After thì đợi đúng số giây đó (tối đa 30 s); còn lại backoff 1 s, 2 s. */
export function retryDelay(attempt: number, error: unknown): number {
  if (error instanceof ApiError && error.status === 429 && error.retryAfterSeconds) {
    return Math.min(error.retryAfterSeconds, 30) * 1000;
  }
  return Math.min(1000 * 2 ** attempt, 8000);
}

/**
 * Mặc định chung cho Admin_Portal. `staleTime` 30 s: chuyển qua lại giữa các màn không gọi lại BFF liên tục, nhưng dữ
 * liệu quản trị vẫn mới (quay lại tab thì làm mới). Mutation không bao giờ tự thử lại (không chắc idempotent).
 * Query riêng vẫn ghi đè được (ví dụ `meQueryOptions` không thử lại 401).
 */
export function makeQueryClient(onUnauthorized?: () => void): QueryClient {
  const handle = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) onUnauthorized?.();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError: handle }),
    mutationCache: new MutationCache({ onError: handle }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        retryDelay,
      },
      mutations: {
        retry: false,
      },
    },
  });
}