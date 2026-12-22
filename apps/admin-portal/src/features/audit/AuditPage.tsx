import { PageHeader } from '@/components/PageHeader';
import { Button } from '@car-dealership/ui/components/button';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@car-dealership/ui/components/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@car-dealership/ui/components/table';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import { dateRangeToIso, type TableConfig, type TableState } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { api, withQuery } from '@/lib/api/client';
import type { Paged } from '@/lib/api/hooks';
import { ACTIONS, ENTITY_TYPES, formatOccurredAt, formatValue } from './auditFormat';

export interface AuditChange { field: string; before?: unknown; after?: unknown; sensitive: boolean }
export interface AuditEntry {
  id: string; occurredAt: string; actorId?: string | null; actorEmail?: string | null;
  action: string; entityType: string; entityId: string; correlationId: string; changes: AuditChange[];
}

const GUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** Mặc định 50 dòng, tối đa 100; bộ lọc kết hợp AND ở server. */
export const AUDIT_TABLE: TableConfig = {
  pageSizeOptions: [10, 20, 50, 100],
  defaultPageSize: 50,
  sortable: [],
  filters: [
    { key: 'actorId', label: 'Mã người thực hiện', type: 'text', pattern: GUID },
    { key: 'entityType', label: 'Loại thực thể', type: 'select', options: ENTITY_TYPES.map((t) => ({ value: t, label: t })) },
    { key: 'entityId', label: 'Mã thực thể', type: 'text' },
    { key: 'action', label: 'Hành động', type: 'select', options: ACTIONS.map((a) => ({ value: a, label: a })) },
    { key: 'time', label: 'Thời gian', type: 'date-range' },
  ],
};

export function auditQueryPath(state: TableState): string {
  const { from, to } = dateRangeToIso(state.filters.timeFrom, state.filters.timeTo);
  return withQuery('/api/admin/audit-logs', {
    page: state.page,
    pageSize: state.pageSize,
    actorId: state.filters.actorId,
    entityType: state.filters.entityType,
    entityId: state.filters.entityId,
    action: state.filters.action,
    from,
    to,
  });
}

export function AuditPage() {
  const [state, dispatch] = useTableState(AUDIT_TABLE);
  const list = useQuery({
    queryKey: ['audit', state],
    queryFn: ({ signal }) => api.get<Paged<AuditEntry>>(auditQueryPath(state), signal),
    placeholderData: keepPreviousData,
  });
  const [detail, setDetail] = useState<AuditEntry | null>(null);

  const columns = useMemo<ColumnDef<AuditEntry>[]>(() => [
    { id: 'time', header: 'Thời gian (GMT+7)', cell: ({ row }) => <time dateTime={row.original.occurredAt}>{formatOccurredAt(row.original.occurredAt)}</time> },
    { id: 'actor', header: 'Người thực hiện', cell: ({ row }) => row.original.actorEmail ?? row.original.actorId ?? 'Hệ thống' },
    { id: 'action', header: 'Hành động', accessorKey: 'action' },
    { id: 'entity', header: 'Thực thể', cell: ({ row }) => `${row.original.entityType} · ${row.original.entityId}` },
    {
      id: 'detail', header: () => <span className="sr-only">Chi tiết</span>,
      cell: ({ row }) => <Button size="sm" variant="outline" onClick={() => setDetail(row.original)}>Xem thay đổi</Button>,
    },
  ], []);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Nhật ký thao tác" description="Lịch sử thay đổi dữ liệu, chỉ đọc. Giờ hiển thị theo GMT+7." />
      <DataTable
        caption="Nhật ký thao tác (chỉ đọc)" columns={columns} data={list.data?.items ?? []} total={list.data?.totalCount ?? 0}
        state={state} dispatch={dispatch} config={AUDIT_TABLE} hideSearch isLoading={list.isPending} error={list.error}
        onRetry={() => void list.refetch()} getRowId={(e) => e.id}
      />
      <Dialog open={detail !== null} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{detail?.action} · {detail?.entityType}</DialogTitle>
            <DialogDescription>
              {detail && `${formatOccurredAt(detail.occurredAt)} · Correlation: ${detail.correlationId}`}
            </DialogDescription>
          </DialogHeader>
          <ChangesTable changes={detail?.changes ?? []} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ChangesTable({ changes }: { changes: AuditChange[] }) {
  if (changes.length === 0) return <p className="text-sm text-muted-foreground">Không có thay đổi chi tiết.</p>;
  return (
    <div className="min-w-0 overflow-x-auto rounded-md border">
      <Table>
        <caption className="sr-only">Thay đổi trước và sau</caption>
        <TableHeader>
          <TableRow><TableHead>Trường</TableHead><TableHead>Trước</TableHead><TableHead>Sau</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {changes.map((c) => (
            <TableRow key={c.field}>
              <TableCell className="font-medium">{c.field}</TableCell>
              {c.sensitive ? (
                <TableCell colSpan={2} className="text-muted-foreground">Trường nhạy cảm: chỉ ghi nhận có thay đổi, không lưu giá trị.</TableCell>
              ) : (
                <>
                  <TableCell className="break-all">{formatValue(c.before)}</TableCell>
                  <TableCell className="break-all">{formatValue(c.after)}</TableCell>
                </>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}