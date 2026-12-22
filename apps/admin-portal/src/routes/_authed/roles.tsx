import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { UsersPage } from '@/features/users/UsersPage';

/** Ma trận quyền nằm ở tab thứ hai của màn Người dùng & phân quyền; route này giữ liên kết cũ. */
export const Route = createFileRoute('/_authed/roles')({
  component: () => (
    <RequirePermission permissions={['Users.Manage']}>
      <UsersPage initialTab="matrix" />
    </RequirePermission>
  ),
});