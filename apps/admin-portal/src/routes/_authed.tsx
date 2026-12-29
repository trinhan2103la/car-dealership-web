import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthedLayout } from '@/features/auth/AuthedLayout';
import { ApiError } from '@/lib/api';
import { meQueryOptions } from '@/lib/auth';
import { ensureAccessToken } from '@/lib/auth-client';

/** Layout route bảo vệ: chưa có token → refresh bằng cookie; không lấy được token hoặc /me trả 401 → /login?returnTo=…. */
export const Route = createFileRoute('/_authed')({
  beforeLoad: async ({ context, location }) => {
    const toLogin = () =>
      redirect({ to: '/login', search: { returnTo: location.href } });

    if (!(await ensureAccessToken())) throw toLogin();
    try {
      const me = await context.queryClient.ensureQueryData(meQueryOptions);
      return { me };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw toLogin();
      throw error;
    }
  },
  component: AuthedLayout,
});
