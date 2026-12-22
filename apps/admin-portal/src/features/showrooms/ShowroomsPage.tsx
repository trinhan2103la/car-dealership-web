import { Button } from '@car-dealership/ui/components/button';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import type { TableConfig } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { PageHeader } from '@/components/PageHeader';
import { usePagedList } from '@/lib/api/hooks';
import { StatusBadge } from '../catalog/StatusBadge';
import { ShowroomFormDialog, type Showroom } from './ShowroomFormDialog';

export function ShowroomsPage() {
  // Danh sách tỉnh cho bộ lọc: lấy từ toàn bộ showroom (tối đa 100).
  const all = usePagedList<Showroom>('showrooms', '/api/admin/showrooms', {
    page: 1,
    pageSize: 100,
    q: '',
    filters: {},
  });
  const provinces = useMemo(
    () => [...new Set((all.data?.items ?? []).map((s) => s.province))].sort(),
    [all.data],
  );
  const config = useMemo<TableConfig>(
    () => ({
      sortable: [],
      filters: [
        {
          key: 'province',
          label: 'Tỉnh/thành',
          type: 'select',
          options: provinces.map((p) => ({ value: p, label: p })),
        },
        {
          key: 'status',
          label: 'Trạng thái',
          type: 'select',
          options: [
            { value: 'Active', label: 'Hoạt động' },
            { value: 'Inactive', label: 'Ngưng' },
          ],
        },
      ],
    }),
    [provinces],
  );
  const [state, dispatch] = useTableState(config);
  const list = usePagedList<Showroom>(
    'showrooms',
    '/api/admin/showrooms',
    state,
  );
  const [editing, setEditing] = useState<Showroom | 'new' | null>(null);

  const columns = useMemo<ColumnDef<Showroom>[]>(
    () => [
      {
        id: 'name',
        header: 'Showroom',
        cell: ({ row }) => (
          <div>
            <b className="font-semibold">{row.original.name}</b>
            <div className="text-[13px] text-muted-foreground">
              {row.original.address}
            </div>
          </div>
        ),
      },
      { id: 'province', header: 'Tỉnh/thành', accessorKey: 'province' },
      {
        id: 'contact',
        header: 'Liên hệ',
        cell: ({ row }) => (
          <div className="text-[13px] tabular-nums text-muted-foreground">
            {row.original.phone}
            {row.original.email && (
              <>
                <br />
                {row.original.email}
              </>
            )}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={`Sửa ${row.original.name}`}
              title="Sửa"
              onClick={() => setEditing(row.original)}
            >
              <Pencil className="size-4" aria-hidden />
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Showroom"
        description="Điểm trưng bày và nhận lead. Showroom Inactive bị ẩn khỏi website và form lead."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> Thêm showroom
          </Button>
        }
      />
      <DataTable
        caption="Danh sách showroom"
        columns={columns}
        data={list.data?.items ?? []}
        total={list.data?.totalCount ?? 0}
        state={state}
        dispatch={dispatch}
        config={config}
        isLoading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        searchLabel="Tìm theo tên, địa chỉ…"
        getRowId={(s) => s.id}
      />
      <ShowroomFormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        showroom={editing && editing !== 'new' ? editing : undefined}
      />
    </>
  );
}
