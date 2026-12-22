import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createMemoryHistory } from '@tanstack/react-router';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppToaster } from '@/components/feedback/toast';
import { createAppRouter } from '@/app/router';
import { __resetAuthClientForTests } from '@/lib/auth-client';
import { makeQueryClient } from '@/lib/query-client';
import { tokenStore } from '@/lib/token-store';
import { adminUser, installMsw } from '../msw/setup';
import { server } from '../msw/server';

installMsw();

function renderApp(initial = '/login') {
  const queryClient = makeQueryClient();
  const router = createAppRouter(queryClient, createMemoryHistory({ initialEntries: [initial] }));
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <AppToaster />
    </QueryClientProvider>,
  );
  return router;
}

const loginResponse = (permissions: string[]) => ({
  accessToken: 'access-token-1',
  tokenType: 'Bearer',
  expiresIn: 900,
  user: adminUser(permissions),
});

beforeEach(() => {
  tokenStore.clear();
  __resetAuthClientForTests();
});

describe('luồng đăng nhập', () => {
  it('thành công → vào trang chủ, menu chỉ gồm mục đúng Permission', async () => {
    const permissions = ['Catalog.Edit', 'Settings.Manage'];
    server.use(
      http.post('/api/admin/auth/login', () => HttpResponse.json(loginResponse(permissions))),
      http.get('/api/admin/auth/me', () => HttpResponse.json({ user: adminUser(permissions) })),
    );
    renderApp();

    await userEvent.type(await screen.findByLabelText('Email'), 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Mật khẩu'), 'correct-horse-battery');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByRole('heading', { name: /Xin chào admin@example.com/ })).toBeInTheDocument();
    const menu = screen.getAllByRole('navigation', { name: /Menu chính/ })[0]!;
    for (const label of ['Trang chủ', 'Hãng xe', 'Mẫu xe', 'Cấu hình website']) {
      expect(within(menu).getByText(label)).toBeInTheDocument();
    }
    for (const label of ['Người dùng', 'Nhật ký thao tác', 'Showroom', 'Ma trận quyền']) {
      expect(within(menu).queryByText(label)).not.toBeInTheDocument();
    }
  });

  it('sai mật khẩu → lỗi trong vùng aria-live, giữ nguyên email, không chuyển trang', async () => {
    server.use(
      http.post('/api/admin/auth/login', () =>
        HttpResponse.json(
          { title: 'Email hoặc mật khẩu không đúng', status: 401, code: 'InvalidCredentials' },
          { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const router = renderApp();

    const email = await screen.findByLabelText('Email');
    await userEvent.type(email, 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Mật khẩu'), 'sai-mat-khau-123');
    await userEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    const alert = await screen.findByText('Email hoặc mật khẩu không đúng');
    expect(alert.closest('[aria-live]')).toHaveAttribute('role', 'alert');
    expect(email).toHaveValue('admin@example.com');
    expect(router.state.location.pathname).toBe('/login');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled());
  });

  it('chưa đăng nhập mà mở trang cần quyền → về /login kèm returnTo', async () => {
    server.use(http.post('/api/admin/auth/refresh', () => new HttpResponse(null, { status: 401 })));
    const router = renderApp('/brands?page=2');
    await screen.findByLabelText('Email');
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toMatchObject({ returnTo: '/brands?page=2' });
  });
});