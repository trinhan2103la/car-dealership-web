import type { QueryClient } from '@tanstack/react-query';
import { loginUrlForExpiredSession } from '@/features/auth/safeReturnTo';
import { tokenStore } from '@/lib/token-store';

interface Nav {
  pathname: string;
  href: string;
}

/**
 * Mọi 401 ở request dữ liệu (phiên bị thu hồi, refresh thất bại) → xóa token + cache, chuyển `/login?returnTo=…&expired=1`.
 * Bỏ qua khi đang ở /login (đăng nhập sai cũng là 401) và chỉ chạy một lần cho nhiều request 401 đồng thời.
 */
export function createUnauthorizedHandler(
  queryClient: QueryClient,
  location: () => Nav,
  go: (url: string) => void,
) {
  let handling = false;
  return () => {
    const here = location();
    if (handling || here.pathname === '/login') return;
    handling = true;
    tokenStore.clear();
    queryClient.clear();
    go(loginUrlForExpiredSession(here.href));
    // Cho phép lần hết hạn kế tiếp sau khi người dùng đăng nhập lại.
    setTimeout(() => (handling = false), 1000);
  };
}