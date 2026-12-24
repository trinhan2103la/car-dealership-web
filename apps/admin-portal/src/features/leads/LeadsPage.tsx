import { Button } from '@car-dealership/ui/components/button';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import { dateRangeToIso, type TableConfig, type TableState } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { PageHeader } from '@/components/PageHeader';
import { api, withQuery } from '@/lib/api/client';
import type { Paged } from '@/lib/api/hooks';
import { StatusBadge } from '../catalog/StatusBadge';
import { LeadDetailSheet } from './LeadDetailSheet';
import { useLeadLookups } from './lookups';
import { formatVnTime, LEAD_STATUSES, STATUS_LABEL, TEST_DRIVE_STATUSES, TYPE_LABEL, type LeadListItem, type LeadType } from './types';
/** Tối đa 50 dòng/trang (Req 12.10); bộ lọc kết hợp AND ở server. */
export function leadsTableConfig(
  showroomOptions: readonly { value: string; label: string }[],
  modelOptions: readonly { value: string; label: string }[],
): TableConfig {
  return {
    pageSizeOptions: [10, 20, 50],
    defaultPageSize: 50,
    sortable: [],
    filters: [
      {
        key: 'type',
        label: 'Loại',
        type: 'select',
        options: (Object.keys(TYPE_LABEL) as LeadType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] })),
      },
      {
        key: 'status',
        label: 'Trạng thái',
        type: 'select',
        options: [...LEAD_STATUSES, ...TEST_DRIVE_STATUSES].map((s) => ({ value: s, label: STATUS_LABEL[s] })),
      },
      { key: 'showroomId', label: 'Showroom', type: 'select', options: showroomOptions },
      { key: 'carModelId', label: 'Mẫu xe', type: 'select', options: modelOptions },
      { key: 'created', label: 'Ngày tạo', type: 'date-range' },
      { key: 'isPossibleDuplicate', label: 'Có thể trùng', type: 'checkbox' },
    ],
  };
}
export function leadsQueryPath(state: TableState): string {
  const { from, to } = dateRangeToIso(state.filters.createdFrom, state.filters.createdTo);
  return withQuery('/api/admin/leads', {
    page: state.page,
    pageSize: state.pageSize,
    type: state.filters.type,
    status: state.filters.status,
    showroomId: state.filters.showroomId,
    carModelId: state.filters.carModelId,
    isPossibleDuplicate: state.filters.isPossibleDuplicate,
    from,
    to,
  });
}
/** Danh sách Lead (Req 12.10–12.12): SĐT/email đã che; bấm dòng mở chi tiết đầy đủ. */
export function LeadsPage() {
  const lookups = useLeadLookups();
  const config = useMemo(
    () => leadsTableConfig(lookups.showroomOptions, lookups.modelOptions),
    [lookups.showroomOptions, lookups.modelOptions],
  );
  const [state, dispatch] = useTableState(config);
  const list = useQuery({
    queryKey: ['leads', 'list', state],
    queryFn: ({ signal }) => api.get<Paged<LeadListItem>>(leadsQueryPath(state), signal),
    placeholderData: keepPreviousData,
  });
  const [openId, setOpenId] = useState<string | null>(null);
  const columns = useMemo<ColumnDef<LeadListItem>[]>(
    () => [
      { id: 'code', header: 'Mã', cell: ({ row }) => <span className="font-mono text-[13px]">{row.original.referenceCode}</span> },
      {
        id: 'customer',
        header: 'Khách hàng',
        cell: ({ row }) => (
          <div>
            <b className="font-semibold">{row.original.fullName}</b>
            <div className="text-[13px] tabular-nums text-muted-foreground">
              {row.original.phoneMasked} · {row.original.emailMasked ?? '—'}
            </div>
          </div>
        ),
      },
      {
        id: 'type',
        header: 'Loại',
        cell: ({ row }) => (
          <span>
            {TYPE_LABEL[row.original.type]}
            {row.original.isPossibleDuplicate ? (
              <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">Có thể trùng</span>
            ) : null}
          </span>
        ),
      },
      {
        id: 'target',
        header: 'Mẫu xe / Showroom',
        cell: ({ row }) => (
          <div>
            {lookups.modelName(row.original.carModelId)}
            <div className="text-[13px] text-muted-foreground">{lookups.showroomName(row.original.showroomId)}</div>
          </div>
        ),
      },
      { id: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'created',
        header: 'Tạo lúc',
        cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatVnTime(row.original.creationTime)}</span>,
      },
      {
        id: 'open',
        header: () => <span className="sr-only">Thao tác</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={`Mở chi tiết ${row.original.referenceCode}`}
              onClick={() => setOpenId(row.original.id)}
            >
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
        ),
      },
    ],
    [lookups],
  );
  return (
    <>
      <PageHeader
        title="Khách hàng quan tâm"
        description="Yêu cầu tư vấn, liên hệ showroom và đăng ký lái thử. Nhân viên có Showroom_Scope chỉ thấy lead thuộc showroom được gán và lead chưa gắn showroom."
      />
      <DataTable
        caption="Danh sách lead"
        columns={columns}
        data={list.data?.items ?? []}
        total={list.data?.totalCount ?? 0}
        state={state}
        dispatch={dispatch}
        config={config}
        hideSearch
        isLoading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        emptyMessage="Chưa có lead nào khớp bộ lọc."
        getRowId={(l) => l.id}
      />
      <LeadDetailSheet id={openId} onOpenChange={(o) => !o && setOpenId(null)} onSelect={setOpenId} />
    </>
  );
}
