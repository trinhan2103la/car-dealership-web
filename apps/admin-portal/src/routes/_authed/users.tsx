import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { UsersPage } from '@/features/users/UsersPage';

export const Route = createFileRoute('/_authed/users')({
  component: () => (
    <RequirePermission permissions={['Users.Manage']}>
      <UsersPage />
    </RequirePermission>
  ),
});