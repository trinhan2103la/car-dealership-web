import { Button } from '@car-dealership/ui/components/button';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import { dateRangeToIso, type TableConfig, type TableState } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { notifyError } from '@/components/feedback/toast';
import { PageHeader } from '@/components/PageHeader';
import { api, withQuery } from '@/lib/api/client';
import type { Paged } from '@/lib/api/hooks';
import { StatusBadge } from '../catalog/StatusBadge';
import { LeadDetailSheet } from '../leads/LeadDetailSheet';
import { useLeadLookups } from '../leads/lookups';
import { formatVnTime, STATUS_LABEL, TEST_DRIVE_STATUSES, useCanManageLeads, type LeadListItem } from '../leads/types';
import { CancelTestDriveDialog, CompleteTestDriveButton, ConfirmTestDriveDialog } from './TestDriveActions';
export function testDrivesTableConfig(
  showroomOptions: readonly { value: string; label: string }[],
  modelOptions: readonly { value: string; label: string }[],
): TableConfig {
  return {
    pageSizeOptions: [10, 20, 50],
    defaultPageSize: 50,
    sortable: [],
    filters: [
      { key: 'status', label: 'Trạng thái', type: 'select', options: TEST_DRIVE_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
      { key: 'showroomId', label: 'Showroom', type: 'select', options: showroomOptions },
      { key: 'carModelId', label: 'Mẫu xe', type: 'select', options: modelOptions },
      { key: 'slot', label: 'Ngày lái thử', type: 'date-range' },
    ],
  };
}
/** Khoảng ngày lái thử (hai biên, ngày theo +07:00) → UTC; lọc theo giờ đã xác nhận, chưa có thì giờ mong muốn (Req 13.11). */
export function testDrivesQueryPath(state: TableState): string {
  const { from, to } = dateRangeToIso(state.filters.slotFrom, state.filters.slotTo);
  return withQuery('/api/admin/test-drives', {
    page: state.page,
    pageSize: state.pageSize,
    status: state.filters.status,
    showroomId: state.filters.showroomId,
    carModelId: state.filters.carModelId,
    from,
    to,
  });
}
/** Lịch lái thử (Req 13): danh sách lọc AND, Xác nhận / Hoàn thành / Hủy theo trạng thái hiện tại. */
export function TestDrivesPage() {
  const canManage = useCanManageLeads();
  const lookups = useLeadLookups();
  const config = useMemo(
    () => testDrivesTableConfig(lookups.showroomOptions, lookups.modelOptions),
    [lookups.showroomOptions, lookups.modelOptions],
  );
  const [state, dispatch] = useTableState(config);
  const list = useQuery({
    queryKey: ['test-drives', 'list', state],
    queryFn: ({ signal }) => api.get<Paged<LeadListItem>>(testDrivesQueryPath(state), signal),
    placeholderData: keepPreviousData,
  });
  const [confirming, setConfirming] = useState<LeadListItem | null>(null);
  const [cancelling, setCancelling] = useState<LeadListItem | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const columns = useMemo<ColumnDef<LeadListItem>[]>(
    () => [
      {
        id: 'code',
        header: 'Mã',
        cell: ({ row }) => (
          <button type="button" className="font-mono text-[13px] underline-offset-2 hover:underline" onClick={() => setOpenId(row.original.id)}>
            {row.original.referenceCode}
          </button>
        ),
      },
      {
        id: 'customer',
        header: 'Khách hàng',
        cell: ({ row }) => (
          <div>
            <b className="font-semibold">{row.original.fullName}</b>
            <div className="text-[13px] tabular-nums text-muted-foreground">{row.original.phoneMasked}</div>
          </div>
        ),
      },
      { id: 'model', header: 'Mẫu xe', cell: ({ row }) => lookups.modelName(row.original.carModelId) },
      { id: 'showroom', header: 'Showroom', cell: ({ row }) => lookups.showroomName(row.original.showroomId) },
      { id: 'preferred', header: 'Mong muốn', cell: ({ row }) => <span className="tabular-nums">{formatVnTime(row.original.preferredAt)}</span> },
      { id: 'confirmed', header: 'Xác nhận', cell: ({ row }) => <span className="tabular-nums">{formatVnTime(row.original.confirmedSlotAt)}</span> },
      { id: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: 'Thao tác',
        cell: ({ row }) => {
          const item = row.original;
          if (!canManage) return null;
          if (item.status === 'Registered')
            return (
              <div className="flex gap-2 whitespace-nowrap">
                <Button size="sm" onClick={() => setConfirming(item)}>
                  Xác nhận
                </Button>
                <Button size="sm" variant="outline" onClick={() => setCancelling(item)}>
                  Hủy
                </Button>
              </div>
            );
          if (item.status === 'Confirmed')
            return (
              <div className="flex gap-2 whitespace-nowrap">
                <CompleteTestDriveButton item={item} onError={(e) => notifyError(e)} />
                <Button size="sm" variant="outline" onClick={() => setCancelling(item)}>
                  Hủy
                </Button>
              </div>
            );
          return <span className="text-[13px] text-muted-foreground">Trạng thái kết thúc</span>;
        },
      },
    ],
    [lookups, canManage],
  );
  return (
    <>
      <PageHeader
        title="Lịch lái thử"
        description="Đã đăng ký → Đã xác nhận → Hoàn thành; hủy từ Đã đăng ký hoặc Đã xác nhận. Giờ theo Asia/Ho_Chi_Minh."
      />
      <DataTable
        caption="Danh sách lịch lái thử"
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
        emptyMessage="Chưa có lịch lái thử nào khớp bộ lọc."
        getRowId={(l) => l.id}
      />
      <ConfirmTestDriveDialog
        item={confirming}
        openingHours={lookups.showroom(confirming?.showroomId)?.openingHours}
        onClose={() => setConfirming(null)}
      />
      <CancelTestDriveDialog item={cancelling} onClose={() => setCancelling(null)} />
      <LeadDetailSheet id={openId} onOpenChange={(o) => !o && setOpenId(null)} onSelect={setOpenId} />
    </>
  );
}
