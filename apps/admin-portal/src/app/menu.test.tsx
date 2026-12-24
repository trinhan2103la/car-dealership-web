import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { meQueryOptions } from '@/lib/auth';
import { permissionsForPath, visibleMenu } from './menu';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

const labels = (perms: string[]) => visibleMenu(perms).map((i) => i.label);

describe('visibleMenu', () => {
  it('không quyền → chỉ Trang chủ', () => {
    expect(labels([])).toEqual(['Trang chủ']);
  });
  it('ContentEditor thấy catalog + settings, không thấy users/audit', () => {
    const l = labels(['Catalog.Edit', 'Catalog.Publish', 'Settings.Manage']);
    expect(l).toEqual(expect.arrayContaining(['Hãng xe', 'Mẫu xe', 'Cấu hình website']));
    expect(l).not.toContain('Người dùng & quyền');
    expect(l).not.toContain('Audit log');
  });
  it('Leads.View thấy Khách hàng quan tâm và Lịch lái thử', () => {
    expect(labels(['Leads.View'])).toEqual(['Trang chủ', 'Khách hàng quan tâm', 'Lịch lái thử']);
  });
});

describe('permissionsForPath', () => {
  it('khớp theo đoạn đầu', () => {
    expect(permissionsForPath('/users/123')).toEqual(['Users.Manage']);
    expect(permissionsForPath('/')).toBeUndefined();
  });
});

function renderGuard(permissions: string[], child: () => void) {
  const qc = new QueryClient();
  qc.setQueryData(meQueryOptions.queryKey, {
    user: { userId: '1', email: 'a@b.c', roles: [], permissions },
  });
  const Child = () => {
    child();
    return <p>nội dung</p>;
  };
  render(
    <QueryClientProvider client={qc}>
      <Suspense>
        <RequirePermission permissions={['Users.Manage']}>
          <Child />
        </RequirePermission>
      </Suspense>
    </QueryClientProvider>,
  );
}

describe('RequirePermission', () => {
  it('thiếu quyền → trang không có quyền, không render nội dung', () => {
    const spy = vi.fn();
    renderGuard(['Catalog.Edit'], spy);
    expect(screen.getByText('Không có quyền truy cập')).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });
  it('đủ quyền → render nội dung', () => {
    renderGuard(['Users.Manage'], vi.fn());
    expect(screen.getByText('nội dung')).toBeInTheDocument();
  });
});