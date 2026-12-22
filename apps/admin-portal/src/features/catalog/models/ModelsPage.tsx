import { Button } from '@car-dealership/ui/components/button';
import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import type { TableConfig } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { usePagedList } from '@/lib/api/hooks';
import { StatusBadge } from '../StatusBadge';
import type { Brand, CarModelSummary } from '../types';

const STATUSES = [
  { value: 'Draft', label: 'Nháp' },
  { value: 'Published', label: 'Đã xuất bản' },
  { value: 'Hidden', label: 'Đã ẩn' },
  { value: 'Archived', label: 'Lưu trữ' },
];

const vnd = new Intl.NumberFormat('vi-VN');
const priceRange = (m: CarModelSummary) =>
  m.minPublishedPrice == null
    ? '—'
    : m.maxPublishedPrice === m.minPublishedPrice
      ? `${vnd.format(m.minPublishedPrice)} đ`
      : `${vnd.format(m.minPublishedPrice)} – ${vnd.format(m.maxPublishedPrice ?? m.minPublishedPrice)} đ`;

export function ModelsPage() {
  // Danh sách hãng để lọc và đổi brandId → tên (tối đa 100 hãng là đủ cho demo).
  const brandsQuery = usePagedList<Brand>(
    'brands',
    '/api/admin/brands',
    { page: 1, pageSize: 100, q: '', filters: {} },
  );
  const brands = brandsQuery.data?.items ?? [];
  const config = useMemo<TableConfig>(
    () => ({
      sortable: [],
      filters: [
        { key: 'brandId', label: 'Hãng', type: 'select', options: brands.map((b) => ({ value: b.id, label: b.name })) },
        { key: 'status', label: 'Trạng thái', type: 'select', options: STATUSES },
      ],
    }),
    [brands],
  );
  const [state, dispatch] = useTableState(config);
  const list = usePagedList<CarModelSummary>('car-models', '/api/admin/car-models', state);
  const brandName = useMemo(() => new Map(brands.map((b) => [b.id, b.name])), [brands]);

  const columns = useMemo<ColumnDef<CarModelSummary>[]>(
    () => [
      {
        id: 'name',
        header: 'Mẫu xe',
        cell: ({ row }) => (
          <Link to="/models/$id" params={{ id: row.original.id }} className="font-medium text-primary underline-offset-2 hover:underline">
            {row.original.name}
          </Link>
        ),
      },
      { id: 'brand', header: 'Hãng', cell: ({ row }) => brandName.get(row.original.brandId) ?? '—' },
      { id: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { id: 'price', header: 'Giá', cell: ({ row }) => priceRange(row.original) },
      { id: 'featured', header: 'Nổi bật', cell: ({ row }) => (row.original.isFeatured ? 'Có' : '') },
    ],
    [brandName],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Mẫu xe</h1>
        <Button asChild>
          <Link to="/models/$id" params={{ id: 'new' }}>
            Thêm mẫu xe
          </Link>
        </Button>
      </div>
      <DataTable
        caption="Danh sách mẫu xe"
        columns={columns}
        data={list.data?.items ?? []}
        total={list.data?.totalCount ?? 0}
        state={state}
        dispatch={dispatch}
        config={config}
        isLoading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        searchLabel="Tìm theo tên"
        getRowId={(m) => m.id}
      />
    </div>
  );
}