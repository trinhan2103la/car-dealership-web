import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { RoleMatrixPage } from '@/features/users/RoleMatrixPage';

export const Route = createFileRoute('/_authed/roles')({
  component: () => (
    <RequirePermission permissions={['Users.Manage']}>
      <RoleMatrixPage />
    </RequirePermission>
  ),
});