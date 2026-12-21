import { createFileRoute } from '@tanstack/react-router';
import { RequirePermission } from '@/features/auth/RequirePermission';
import { ModelEditorPage } from '@/features/catalog/models/ModelEditorPage';

export const Route = createFileRoute('/_authed/models/$id')({
  component: ModelEditorRoute,
});

function ModelEditorRoute() {
  const { id } = Route.useParams();
  return (
    <RequirePermission permissions={['Catalog.Edit']}>
      <ModelEditorPage id={id} />
    </RequirePermission>
  );
}