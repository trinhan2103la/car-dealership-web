import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from '@tanstack/react-router';
import './index.css';
import { AppProviders } from './app/providers';
import { createAppRouter } from './app/router';
import { createUnauthorizedHandler } from './app/session';
import { installVisibilityRefresh, onLoggedOut } from './lib/auth-client';
import { makeQueryClient } from './lib/query-client';

let handleUnauthorized = () => {};
const queryClient = makeQueryClient(() => handleUnauthorized());
const router = createAppRouter(queryClient);
handleUnauthorized = createUnauthorizedHandler(
  queryClient,
  () => ({
    pathname: router.state.location.pathname,
    href: router.state.location.href,
  }),
  (url) => void router.history.replace(url),
);

// Quay lại tab / mở khóa màn hình → refresh access token nếu sắp hết hạn.
installVisibilityRefresh();

// Đăng xuất ở tab khác → tab này xóa dữ liệu và về trang đăng nhập.
onLoggedOut(() => {
  queryClient.clear();
  void router.navigate({ to: '/login', replace: true });
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);