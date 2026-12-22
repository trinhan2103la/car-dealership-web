import { PageHeader } from '@/components/PageHeader';
import { Button } from '@car-dealership/ui/components/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import { useTableState } from '@/components/data-table/useTableState';
import type { TableConfig } from '@/components/data-table/tableState';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { notifyError, notifySuccess } from '@/components/feedback/toast';
import { api } from '@/lib/api/client';
import { usePagedList } from '@/lib/api/hooks';
import { ApiError } from '@/lib/api-error';
import { StatusBadge } from '../StatusBadge';
import type { Brand } from '../types';
import { BrandFormDialog } from './BrandFormDialog';

export const BRAND_TABLE: TableConfig = {
  sortable: [],
  filters: [
    {
      key: 'status',
      label: 'Trạng thái',
      type: 'select',
      options: [
        { value: 'Active', label: 'Hoạt động' },
        { value: 'Inactive', label: 'Ngừng hoạt động' },
      ],
    },
  ],
};

export function BrandsPage() {
  const [state, dispatch] = useTableState(BRAND_TABLE);
  const list = usePagedList<Brand>('brands', '/api/admin/brands', state);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Brand | 'new' | null>(null);
  const [toggling, setToggling] = useState<Brand | null>(null);

  const toggle = useMutation({
    mutationFn: (b: Brand) =>
      api.post(`/api/admin/brands/${b.id}/status`, {
        status: b.status === 'Active' ? 'Inactive' : 'Active',
        concurrencyStamp: b.concurrencyStamp,
      }),
    onSuccess: () => {
      notifySuccess('Đã đổi trạng thái hãng xe.');
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
    },
    onError: (error) => {
      // 422: còn mẫu xe đã xuất bản → nêu tên các mẫu cần ẩn trước.
      const names =
        error instanceof ApiError ? error.problem.items?.map((i) => i.name).join(', ') : undefined;
      notifyError(error, names ? `${(error as ApiError).problem.title}: ${names}` : undefined);
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
    },
    onSettled: () => setToggling(null),
  });

  const columns = useMemo<ColumnDef<Brand>[]>(
    () => [
      { id: 'name', header: 'Tên hãng', accessorKey: 'name' },
      { id: 'slug', header: 'Slug', accessorKey: 'slug' },
      { id: 'displayOrder', header: 'Thứ tự', accessorKey: 'displayOrder' },
      { id: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditing(row.original)}>
              Sửa
            </Button>
            <Button size="sm" variant="outline" onClick={() => setToggling(row.original)}>
              {row.original.status === 'Active' ? 'Ngừng hoạt động' : 'Kích hoạt'}
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  const deactivating = toggling?.status === 'Active';
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Hãng xe"
        description="Quản lý thương hiệu xe hiển thị trên website."
        actions={
          <Button onClick={() => setEditing('new')}>Thêm hãng xe</Button>
        }
      />
      <DataTable
        caption="Danh sách hãng xe"
        columns={columns}
        data={list.data?.items ?? []}
        total={list.data?.totalCount ?? 0}
        state={state}
        dispatch={dispatch}
        config={BRAND_TABLE}
        isLoading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        searchLabel="Tìm theo tên"
        getRowId={(b) => b.id}
      />
      <BrandFormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        brand={editing && editing !== 'new' ? editing : undefined}
      />
      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(o) => !o && setToggling(null)}
        title={deactivating ? 'Ngừng hoạt động hãng xe' : 'Kích hoạt hãng xe'}
        entityName={toggling?.name ?? ''}
        consequence={
          deactivating
            ? 'Hãng sẽ không còn hiện ở website. Không thể ngừng nếu hãng còn mẫu xe đã xuất bản.'
            : 'Hãng sẽ hiện lại ở website.'
        }
        confirmLabel={deactivating ? 'Ngừng hoạt động' : 'Kích hoạt'}
        destructive={deactivating}
        pending={toggle.isPending}
        onConfirm={() => toggling && toggle.mutate(toggling)}
      />
    </div>
  );
}