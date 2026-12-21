import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { BrandsPage } from '@/features/catalog/brands/BrandsPage';

export const Route = createFileRoute('/_authed/brands')({
  component: () => (
    <RequirePermission permissions={['Catalog.Edit']}>
      <BrandsPage />
    </RequirePermission>
  ),
});