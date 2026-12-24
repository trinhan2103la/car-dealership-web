import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { LeadsPage } from '@/features/leads/LeadsPage';

export const Route = createFileRoute('/_authed/leads')({
  component: () => (
    <RequirePermission permissions={['Leads.View', 'Leads.Manage']}>
      <LeadsPage />
    </RequirePermission>
  ),
});
