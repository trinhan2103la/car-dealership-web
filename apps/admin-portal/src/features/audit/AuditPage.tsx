import { Button } from '@car-dealership/ui/components/button';
import { TableCell, TableRow } from '@car-dealership/ui/components/table';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import {
  dateRangeToIso,
  type TableConfig,
  type TableState,
} from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { PageHeader } from '@/components/PageHeader';
import { api, withQuery } from '@/lib/api/client';
import type { Paged } from '@/lib/api/hooks';
import {
  ACTIONS,
  ENTITY_TYPES,
  formatOccurredAt,
  formatValue,
} from './auditFormat';

export interface AuditChange {
  field: string;
  before?: unknown;
  after?: unknown;
  sensitive: boolean;
}
export interface AuditEntry {
  id: string;
  occurredAt: string;
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  correlationId: string;
  changes: AuditChange[];
}

const GUID =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** Mặc định 50 dòng, tối đa 100; bộ lọc kết hợp AND ở server. */
export const AUDIT_TABLE: TableConfig = {
  pageSizeOptions: [10, 20, 50, 100],
  defaultPageSize: 50,
  sortable: [],
  filters: [
    {
      key: 'actorId',
      label: 'Mã người thực hiện',
      type: 'text',
      pattern: GUID,
    },
    {
      key: 'entityType',
      label: 'Loại thực thể',
      type: 'select',
      options: ENTITY_TYPES.map((t) => ({ value: t, label: t })),
    },
    {
      key: 'action',
      label: 'Hành động',
      type: 'select',
      options: ACTIONS.map((a) => ({ value: a, label: a })),
    },
    { key: 'entityId', label: 'Mã thực thể', type: 'text' },
    { key: 'time', label: 'Thời gian', type: 'date-range' },
  ],
};

export function auditQueryPath(state: TableState): string {
  const { from, to } = dateRangeToIso(
    state.filters.timeFrom,
    state.filters.timeTo,
  );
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

const FAILURE = /thất bại|fail/i;

export function AuditPage() {
  const [state, dispatch] = useTableState(AUDIT_TABLE);
  const list = useQuery({
    queryKey: ['audit', state],
    queryFn: ({ signal }) =>
      api.get<Paged<AuditEntry>>(auditQueryPath(state), signal),
    placeholderData: keepPreviousData,
  });
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const columns = useMemo<ColumnDef<AuditEntry>[]>(
    () => [
      {
        id: 'expand',
        header: () => <span className="sr-only">Chi tiết</span>,
        cell: ({ row }) => (
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            aria-expanded={open.has(row.original.id)}
            aria-label="Xem thay đổi"
            onClick={() => toggle(row.original.id)}
          >
            {open.has(row.original.id) ? (
              <ChevronDown className="size-4" aria-hidden />
            ) : (
              <ChevronRight className="size-4" aria-hidden />
            )}
          </Button>
        ),
      },
      {
        id: 'time',
        header: 'Thời điểm (GMT+7)',
        cell: ({ row }) => (
          <time dateTime={row.original.occurredAt} className="tabular-nums">
            {formatOccurredAt(row.original.occurredAt)}
          </time>
        ),
      },
      {
        id: 'actor',
        header: 'Người thực hiện',
        cell: ({ row }) =>
          row.original.actorEmail ?? row.original.actorId ?? 'Hệ thống',
      },
      {
        id: 'action',
        header: 'Hành động',
        cell: ({ row }) => (
          <span
            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 ${
              FAILURE.test(row.original.action)
                ? 'bg-red-100 text-red-700'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {row.original.action}
          </span>
        ),
      },
      {
        id: 'entity',
        header: 'Đối tượng',
        cell: ({ row }) =>
          `${row.original.entityType} · ${row.original.entityId}`,
      },
      {
        id: 'corr',
        header: 'Correlation ID',
        cell: ({ row }) => (
          <span className="font-mono text-[12.5px]">
            {row.original.correlationId.slice(0, 8)}…
          </span>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open],
  );

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Chỉ thêm, không sửa/xóa. Giờ hiển thị theo Asia/Ho_Chi_Minh. Giá trị nhạy cảm chỉ hiện tên trường."
      />
      <DataTable
        caption="Nhật ký thao tác (chỉ đọc)"
        columns={columns}
        data={list.data?.items ?? []}
        total={list.data?.totalCount ?? 0}
        state={state}
        dispatch={dispatch}
        config={AUDIT_TABLE}
        hideSearch
        isLoading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        getRowId={(e) => e.id}
        renderSubRow={(entry) =>
          open.has(entry.id) ? (
            <TableRow className="hover:bg-transparent">
              <TableCell />
              <TableCell colSpan={5} className="bg-[#fafbfd] px-3.5 py-3">
                <ChangesTable changes={entry.changes} />
              </TableCell>
            </TableRow>
          ) : null
        }
      />
    </>
  );
}

export function ChangesTable({ changes }: { changes: AuditChange[] }) {
  if (changes.length === 0)
    return (
      <span className="text-[13px] text-muted-foreground">
        Không có thay đổi dữ liệu.
      </span>
    );
  return (
    <div className="min-w-0 overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Thay đổi trước và sau</caption>
        <thead>
          <tr className="bg-muted text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-3.5 py-2">Trường</th>
            <th className="px-3.5 py-2">Trước</th>
            <th className="px-3.5 py-2">Sau</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((c) => (
            <tr key={c.field} className="border-t">
              <td className="px-3.5 py-2 font-mono text-[12.5px]">{c.field}</td>
              {c.sensitive ? (
                <td colSpan={2} className="px-3.5 py-2 text-muted-foreground">
                  Trường nhạy cảm: chỉ ghi nhận có thay đổi, không lưu giá trị.
                </td>
              ) : (
                <>
                  <td className="break-all px-3.5 py-2 text-red-700 line-through">
                    {formatValue(c.before)}
                  </td>
                  <td className="break-all px-3.5 py-2 font-semibold text-green-700">
                    {formatValue(c.after)}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
