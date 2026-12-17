import { QueryClient, isServer } from '@tanstack/react-query';

/** Lỗi đánh dấu `retryable: false` (tham số sai, 4xx) thì không thử lại: gọi lại cũng cho cùng kết quả. */
export interface MaybeRetryable {
  retryable?: boolean;
}

function shouldRetry(failureCount: number, error: unknown): boolean {
  if ((error as MaybeRetryable | null)?.retryable === false) {
    return false;
  }
  // BFF/Core trên free tier có thể đang thức dậy: thử lại tối đa 2 lần (backoff mặc định 1 s, 2 s).
  return failureCount < 2;
}

/**
 * Mặc định chung cho Public_Website. `staleTime` 60 s khớp ISR/revalidate 60 s phía server: dữ liệu server truyền
 * xuống (HydrationBoundary) không bị gọi lại ngay khi hydrate, và quay lại một bộ lọc vừa xem thì hiện ngay.
 */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** Server: mỗi lần render một client riêng (không lẫn dữ liệu giữa các request). Trình duyệt: một client dùng chung. */
export function getQueryClient(): QueryClient {
  if (isServer) {
    return makeQueryClient();
  }
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}