import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { ModelsPage } from '@/features/catalog/models/ModelsPage';

export const Route = createFileRoute('/_authed/models/')({
  component: () => (
    <RequirePermission permissions={['Catalog.Edit']}>
      <ModelsPage />
    </RequirePermission>
  ),
});