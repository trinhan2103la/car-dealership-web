import { useSuspenseQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { hasAnyPermission } from '@/app/menu';
import { NoAccessPage } from '@/app/NoAccessPage';
import { meQueryOptions } from '@/lib/auth';

/**
 * Bọc nội dung route. Thiếu Permission → trang "không có quyền truy cập" và KHÔNG render children, nên các query dữ
 * liệu bên trong không chạy (không gọi API).
 */
export function RequirePermission({
  permissions,
  children,
}: {
  permissions: readonly string[];
  children: ReactNode;
}) {
  const { data } = useSuspenseQuery(meQueryOptions);
  if (!hasAnyPermission(data.user.permissions, permissions)) return <NoAccessPage />;
  return <>{children}</>;
}