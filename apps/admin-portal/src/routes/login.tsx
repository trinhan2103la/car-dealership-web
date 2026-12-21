import { createFileRoute, redirect } from '@tanstack/react-router';
import { safeReturnTo } from '@/lib/auth';
import { tokenStore } from '@/lib/token-store';
import { LoginPage } from '@/features/auth/LoginPage';

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { returnTo?: string; expired?: boolean } => ({
    returnTo: typeof search.returnTo === 'string' ? search.returnTo : undefined,
    expired: search.expired === '1' || search.expired === 1 || search.expired === true ? true : undefined,
  }),
  // Đã có access token còn hạn thì không ở lại trang đăng nhập.
  beforeLoad: ({ search }) => {
    if (tokenStore.isFresh()) {
      throw redirect({ to: safeReturnTo(search.returnTo) });
    }
  },
  component: LoginRoute,
});

function LoginRoute() {
  const { returnTo, expired } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <LoginPage
      expired={expired}
      onSuccess={() => navigate({ to: safeReturnTo(returnTo), replace: true })}
    />
  );
}
