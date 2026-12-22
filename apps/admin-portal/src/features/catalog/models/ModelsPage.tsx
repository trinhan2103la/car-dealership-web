import { Button } from '@car-dealership/ui/components/button';
import { Link } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Star } from 'lucide-react';
import { useMemo } from 'react';
import { CarIllustration } from '@/components/CarIllustration';
import { DataTable } from '@/components/data-table/DataTable';
import type { TableConfig } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { PageHeader } from '@/components/PageHeader';
import { usePagedList } from '@/lib/api/hooks';
import { imageUrl } from '@/lib/image-url';
import { StatusBadge } from '../StatusBadge';
import type { Brand, CarModelSummary } from '../types';

const STATUSES = [
  { value: 'Draft', label: 'Nháp' },
  { value: 'Published', label: 'Đã xuất bản' },
  { value: 'Hidden', label: 'Đã ẩn' },
  { value: 'Archived', label: 'Đã lưu trữ' },
];

/** 458.000.000 → "458 triệu"; 1.029.000.000 → "1,029 tỷ" (cách ghi của thiết kế). */
export const shortVnd = (v: number) =>
  v >= 1e9
    ? `${(v / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 3 })} tỷ`
    : `${Math.round(v / 1e6).toLocaleString('vi-VN')} triệu`;

export const priceRange = (
  m: Pick<CarModelSummary, 'minPublishedPrice' | 'maxPublishedPrice'>,
) =>
  m.minPublishedPrice == null
    ? '—'
    : m.maxPublishedPrice == null || m.maxPublishedPrice === m.minPublishedPrice
      ? shortVnd(m.minPublishedPrice)
      : `${shortVnd(m.minPublishedPrice)} – ${shortVnd(m.maxPublishedPrice)}`;

/** dd/MM/yyyy theo GMT+7 (server trả UTC, có thể thiếu hậu tố Z). */
export const formatDate = (iso: string) => {
  const d = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
};

export function ModelsPage() {
  // Danh sách hãng để lọc và đổi brandId → tên/slug (tối đa 100 hãng là đủ cho demo).
  const brandsQuery = usePagedList<Brand>('brands', '/api/admin/brands', {
    page: 1,
    pageSize: 100,
    q: '',
    filters: {},
  });
  const brands = brandsQuery.data?.items ?? [];
  const config = useMemo<TableConfig>(
    () => ({
      sortable: [],
      filters: [
        {
          key: 'brandId',
          label: 'Thương hiệu',
          type: 'select',
          options: brands.map((b) => ({ value: b.id, label: b.name })),
        },
        {
          key: 'status',
          label: 'Trạng thái',
          type: 'select',
          options: STATUSES,
        },
      ],
    }),
    [brands],
  );
  const [state, dispatch] = useTableState(config);
  const list = usePagedList<CarModelSummary>(
    'car-models',
    '/api/admin/car-models',
    state,
  );
  const brandById = useMemo(
    () => new Map(brands.map((b) => [b.id, b])),
    [brands],
  );

  const columns = useMemo<ColumnDef<CarModelSummary>[]>(
    () => [
      {
        id: 'name',
        header: 'Mẫu xe',
        cell: ({ row }) => {
          const m = row.original;
          const cover = imageUrl(m.id, m.coverStorageKey ?? undefined);
          return (
            <div className="flex items-center gap-3">
              <span className="block h-[42px] w-16 flex-none overflow-hidden rounded-lg border bg-muted">
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <CarIllustration className="size-full" />
                )}
              </span>
              <div className="min-w-0">
                <Link
                  to="/models/$id"
                  params={{ id: m.id }}
                  className="block font-semibold hover:text-primary"
                >
                  {m.name}
                </Link>
                <small className="font-mono text-[12.5px] text-muted-foreground">
                  /{brandById.get(m.brandId)?.slug ?? '…'}/{m.slug}
                </small>
              </div>
            </div>
          );
        },
      },
      {
        id: 'brand',
        header: 'Thương hiệu',
        cell: ({ row }) => brandById.get(row.original.brandId)?.name ?? '—',
      },
      {
        id: 'variants',
        header: 'Phiên bản',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.variantCount ?? '—'}
          </span>
        ),
      },
      {
        id: 'price',
        header: 'Giá tham khảo',
        cell: ({ row }) => priceRange(row.original),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'featured',
        header: 'Nổi bật',
        cell: ({ row }) =>
          row.original.isFeatured ? (
            <Star
              className="size-4 fill-amber-500 text-amber-600"
              aria-label="Nổi bật"
            />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: 'updated',
        header: 'Cập nhật',
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.updatedAt ? formatDate(row.original.updatedAt) : '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button asChild variant="ghost" size="icon" className="size-8">
              <Link
                to="/models/$id"
                params={{ id: row.original.id }}
                aria-label={`Sửa ${row.original.name}`}
                title="Sửa"
              >
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
        ),
      },
    ],
    [brandById],
  );

  return (
    <>
      <PageHeader
        title="Mẫu xe"
        description="Quản lý CarModel, phiên bản, ảnh và trạng thái xuất bản."
        actions={
          <Button asChild>
            <Link to="/models/$id" params={{ id: 'new' }}>
              <Plus className="size-4" aria-hidden /> Thêm mẫu xe
            </Link>
          </Button>
        }
      />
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
        searchLabel="Tìm theo hãng, tên mẫu xe, slug…"
        getRowId={(m) => m.id}
      />
    </>
  );
}
