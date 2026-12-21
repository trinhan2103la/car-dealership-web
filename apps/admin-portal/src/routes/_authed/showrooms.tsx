import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { ShowroomsPage } from '@/features/showrooms/ShowroomsPage';

export const Route = createFileRoute('/_authed/showrooms')({
  component: () => (
    <RequirePermission permissions={['Showrooms.Manage']}>
      <ShowroomsPage />
    </RequirePermission>
  ),
});