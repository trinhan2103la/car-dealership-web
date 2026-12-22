import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { AppLayout } from '@/app/AppLayout';
import { ApiError } from '@/lib/api';
import { logout, meQueryKey, meQueryOptions } from '@/lib/auth';

/** Layout của mọi route sau đăng nhập: nạp /me, hiện khung chung và xử lý đăng xuất. */
export function AuthedLayout() {
  const { data } = useSuspenseQuery(meQueryOptions);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: logout,
    // logout() luôn xóa access token cục bộ và báo các tab khác, kể cả khi BFF lỗi → luôn về /login.
    onSettled: (_data, err) => {
      queryClient.removeQueries({ queryKey: meQueryKey });
      if (err && !(err instanceof ApiError && err.status === 401)) {
        console.warn('Đăng xuất thất bại ở BFF, đã xóa phiên cục bộ.');
      }
      void navigate({ to: '/login', replace: true });
    },
  });
  return (
    <AppLayout
      email={data.user.email}
      roles={data.user.roles}
      permissions={data.user.permissions}
      onLogout={() => mutation.mutate()}
      loggingOut={mutation.isPending}
    />
  );
}