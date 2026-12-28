import { createFileRoute } from '@tanstack/react-router';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';
import { RequirePermission } from '@/features/auth/RequirePermission';
export const Route = createFileRoute('/_authed/analytics')({
  component: () => (
    <RequirePermission permissions={['Analytics.View']}>
      <AnalyticsPage />
    </RequirePermission>
  ),
});
