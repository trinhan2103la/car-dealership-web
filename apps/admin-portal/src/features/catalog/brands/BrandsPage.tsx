import { Button } from '@car-dealership/ui/components/button';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import type { TableConfig } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { PageHeader } from '@/components/PageHeader';
import { usePagedList } from '@/lib/api/hooks';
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
        { value: 'Inactive', label: 'Ngưng' },
      ],
    },
  ],
};

export function BrandsPage() {
  const [state, dispatch] = useTableState(BRAND_TABLE);
  const list = usePagedList<Brand>('brands', '/api/admin/brands', state);
  const [editing, setEditing] = useState<Brand | 'new' | null>(null);

  const columns = useMemo<ColumnDef<Brand>[]>(
    () => [
      {
        id: 'name',
        header: 'Thương hiệu',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span className="grid size-[34px] flex-none place-items-center rounded-[10px] bg-muted text-[13px] font-bold text-slate-700">
              {row.original.name.slice(0, 1).toUpperCase()}
            </span>
            <b className="font-semibold">{row.original.name}</b>
          </div>
        ),
      },
      { id: 'slug', header: 'Slug', cell: ({ row }) => <span className="font-mono text-[12.5px]">{row.original.slug}</span> },
      { id: 'count', header: 'Số mẫu xe', cell: ({ row }) => <span className="tabular-nums">{row.original.carModelCount ?? '—'}</span> },
      { id: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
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
        title="Thương hiệu"
        description="Brand dùng chung cho danh mục. Brand Inactive không thể có xe Published."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> Thêm thương hiệu
          </Button>
        }
      />
      <DataTable
        caption="Danh sách thương hiệu"
        columns={columns}
        data={list.data?.items ?? []}
        total={list.data?.totalCount ?? 0}
        state={state}
        dispatch={dispatch}
        config={BRAND_TABLE}
        isLoading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        searchLabel="Tìm theo tên (không phân biệt hoa thường và dấu)…"
        getRowId={(b) => b.id}
      />
      <BrandFormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        brand={editing && editing !== 'new' ? editing : undefined}
      />
    </>
  );
}