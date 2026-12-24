import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { TestDrivesPage } from '@/features/test-drives/TestDrivesPage';

export const Route = createFileRoute('/_authed/test-drives')({
  component: () => (
    <RequirePermission permissions={['Leads.View', 'Leads.Manage']}>
      <TestDrivesPage />
    </RequirePermission>
  ),
});
