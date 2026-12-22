import { PageHeader } from '@/components/PageHeader';
import { Button } from '@car-dealership/ui/components/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import type { TableConfig } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { notifyError, notifySuccess } from '@/components/feedback/toast';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { usePagedList } from '@/lib/api/hooks';
import { StatusBadge } from '../catalog/StatusBadge';
import { ShowroomFormDialog, type Showroom } from './ShowroomFormDialog';

export function ShowroomsPage() {
  const queryClient = useQueryClient();
  // Danh sách tỉnh cho bộ lọc: lấy từ toàn bộ showroom (tối đa 100).
  const all = usePagedList<Showroom>('showrooms', '/api/admin/showrooms', { page: 1, pageSize: 100, q: '', filters: {} });
  const provinces = useMemo(() => [...new Set((all.data?.items ?? []).map((s) => s.province))].sort(), [all.data]);
  const config = useMemo<TableConfig>(() => ({
    sortable: [],
    filters: [
      { key: 'status', label: 'Trạng thái', type: 'select', options: [{ value: 'Active', label: 'Hoạt động' }, { value: 'Inactive', label: 'Ngừng hoạt động' }] },
      { key: 'province', label: 'Tỉnh/Thành', type: 'select', options: provinces.map((p) => ({ value: p, label: p })) },
    ],
  }), [provinces]);
  const [state, dispatch] = useTableState(config);
  const list = usePagedList<Showroom>('showrooms', '/api/admin/showrooms', state);
  const [editing, setEditing] = useState<Showroom | 'new' | null>(null);
  const [toggling, setToggling] = useState<Showroom | null>(null);

  const toggle = useMutation({
    mutationFn: (s: Showroom) =>
      api.post(`/api/admin/showrooms/${s.id}/status`, { status: s.status === 'Active' ? 'Inactive' : 'Active', concurrencyStamp: s.concurrencyStamp }),
    onSuccess: () => notifySuccess('Đã đổi trạng thái showroom.'),
    onError: (error) => {
      // 422: còn lịch lái thử tương lai (Req 11.7).
      const n = error instanceof ApiError ? error.problem.upcomingTestDriveCount : undefined;
      notifyError(error, n ? `Còn ${n} lịch lái thử sắp tới, hãy xử lý trước khi ngừng hoạt động showroom.` : undefined);
    },
    onSettled: () => { setToggling(null); void queryClient.invalidateQueries({ queryKey: ['showrooms'] }); },
  });

  const columns = useMemo<ColumnDef<Showroom>[]>(() => [
    { id: 'name', header: 'Tên', accessorKey: 'name' },
    { id: 'province', header: 'Tỉnh/Thành', accessorKey: 'province' },
    { id: 'phone', header: 'Điện thoại', accessorKey: 'phone' },
    { id: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: () => <span className="sr-only">Thao tác</span>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(row.original)}>Sửa</Button>
          <Button size="sm" variant="outline" onClick={() => setToggling(row.original)}>
            {row.original.status === 'Active' ? 'Ngừng hoạt động' : 'Kích hoạt'}
          </Button>
        </div>
      ),
    },
  ], []);

  const deactivating = toggling?.status === 'Active';
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Showroom"
        description="Địa chỉ, giờ mở cửa và trạng thái của từng showroom."
        actions={
          <Button onClick={() => setEditing('new')}>Thêm showroom</Button>
        }
      />
      <DataTable
        caption="Danh sách showroom" columns={columns} data={list.data?.items ?? []} total={list.data?.totalCount ?? 0}
        state={state} dispatch={dispatch} config={config} isLoading={list.isPending} error={list.error}
        onRetry={() => void list.refetch()} searchLabel="Tìm theo tên" getRowId={(s) => s.id}
      />
      <ShowroomFormDialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} showroom={editing && editing !== 'new' ? editing : undefined} />
      <ConfirmDialog
        open={toggling !== null} onOpenChange={(o) => !o && setToggling(null)}
        title={deactivating ? 'Ngừng hoạt động showroom' : 'Kích hoạt showroom'} entityName={toggling?.name ?? ''}
        consequence={deactivating ? 'Showroom sẽ không còn hiện ở website và không nhận lịch lái thử mới. Không thể ngừng nếu còn lịch lái thử sắp tới.' : 'Showroom sẽ hiện lại ở website.'}
        confirmLabel={deactivating ? 'Ngừng hoạt động' : 'Kích hoạt'} destructive={deactivating}
        pending={toggle.isPending} onConfirm={() => toggling && toggle.mutate(toggling)}
      />
    </div>
  );
}