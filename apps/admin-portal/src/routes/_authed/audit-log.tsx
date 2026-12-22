import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { AuditPage } from '@/features/audit/AuditPage';

export const Route = createFileRoute('/_authed/audit-log')({
  component: () => (
    <RequirePermission permissions={['AuditLog.View']}>
      <AuditPage />
    </RequirePermission>
  ),
});