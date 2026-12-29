import { Button } from '@car-dealership/ui/components/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@car-dealership/ui/components/sheet';
import { useQuery } from '@tanstack/react-query';
import { Alert } from '@/components/ui/alert';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/problem';
import { StatusBadge } from '../catalog/StatusBadge';
import { LeadNoteForm, LeadTransitionActions } from './actions/LeadActions';
import { useLeadLookups } from './lookups';
import { formatVnTime, STATUS_LABEL, TYPE_LABEL, useCanManageLeads, type LeadDetail, type LeadHistory } from './types';
import { FormSkeleton, Skeleton } from '@/components/feedback/loading';
export const leadDetailQuery = (id: string) => ({
  queryKey: ['leads', 'detail', id] as const,
  queryFn: ({ signal }: { signal?: AbortSignal }) => api.get<LeadDetail>(`/api/admin/leads/${id}`, signal),
});
/** `+84912345678` → `+84 912 345 678`. */
function formatPhone(phone: string): string {
  const m = /^\+84(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return m ? `+84 ${m[1]} ${m[2]} ${m[3]}` : phone;
}
function HistoryLine({ h }: { h: LeadHistory }) {
  const actor = h.actorEmail ?? (h.actorId ? h.actorId : 'Hệ thống');
  return (
    <li className="relative border-l-2 border-slate-200 pb-3 pl-4 text-sm last:pb-0">
      <span className="absolute top-1.5 -left-[5px] size-2 rounded-full bg-slate-400" aria-hidden />
      <b className="font-semibold">{actor}</b>{' '}
      {h.toStatus ? (
        <>
          chuyển {h.fromStatus ? <StatusBadge status={h.fromStatus} /> : null} → <StatusBadge status={h.toStatus} />
          {h.note ? <> · lý do: “{h.note}”</> : null}
        </>
      ) : (
        <>ghi chú: “{h.note}”</>
      )}
      <small className="block text-xs text-muted-foreground tabular-nums">{formatVnTime(h.createdAt)}</small>
    </li>
  );
}
/** Nội dung chi tiết Lead (Req 12.10–12.13): thông tin đầy đủ, Lead liên quan (chỉ những Lead được xem), thao tác, lịch sử. */
export function LeadDetailBody({ lead, onSelect, onReload }: { lead: LeadDetail; onSelect: (id: string) => void; onReload: () => void }) {
  const canManage = useCanManageLeads();
  const lookups = useLeadLookups();
  return (
    <div className="grid gap-5">
      {lead.isPossibleDuplicate || lead.related.length > 0 ? (
        <Alert tone="amber">
          {lead.isPossibleDuplicate ? <b>Có thể trùng. </b> : null}
          {lead.related.length > 0 ? (
            <>
              Lead liên quan:{' '}
              {lead.related.map((r, i) => (
                <span key={r.id}>
                  {i > 0 ? ', ' : null}
                  <button type="button" className="font-mono underline" onClick={() => onSelect(r.id)}>
                    {r.referenceCode}
                  </button>{' '}
                  ({STATUS_LABEL[r.status]})
                </span>
              ))}
              . Chỉ hiển thị lead bạn được phép xem.
            </>
          ) : (
            'Lead gốc nằm ngoài phạm vi bạn được xem.'
          )}
        </Alert>
      ) : null}
      <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Khách hàng</dt>
        <dd className="font-medium">{lead.fullName}</dd>
        <dt className="text-muted-foreground">Điện thoại</dt>
        <dd className="tabular-nums">{formatPhone(lead.phone)}</dd>
        <dt className="text-muted-foreground">Email</dt>
        <dd>{lead.email ?? '—'}</dd>
        <dt className="text-muted-foreground">Mẫu xe</dt>
        <dd>{lookups.modelName(lead.carModelId)}</dd>
        <dt className="text-muted-foreground">Showroom</dt>
        <dd>{lookups.showroomName(lead.showroomId)}</dd>
        {lead.message ? (
          <>
            <dt className="text-muted-foreground">Nội dung</dt>
            <dd className="whitespace-pre-line">{lead.message}</dd>
          </>
        ) : null}
        <dt className="text-muted-foreground">Đồng ý xử lý dữ liệu</dt>
        <dd className="tabular-nums">
          {formatVnTime(lead.consentAt)} · {lead.consentVersion}
        </dd>
      </dl>
      {canManage && lead.type !== 'TestDrive' ? (
        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Chuyển trạng thái</h3>
          <LeadTransitionActions lead={lead} onReload={onReload} />
        </section>
      ) : null}
      {canManage ? (
        <section className="grid gap-2">
          <h3 className="text-sm font-semibold">Ghi chú nội bộ</h3>
          <LeadNoteForm lead={lead} onReload={onReload} />
        </section>
      ) : null}
      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">Lịch sử (chỉ thêm, không sửa)</h3>
        <ol className="grid">
          {[...lead.history].reverse().map((h) => (
            <HistoryLine key={h.id} h={h} />
          ))}
          <li className="relative border-l-2 border-slate-200 pl-4 text-sm">
            <span className="absolute top-1.5 -left-[5px] size-2 rounded-full bg-slate-400" aria-hidden />
            <b className="font-semibold">Hệ thống</b> tạo lead{lead.isPossibleDuplicate ? ', gắn cờ Có thể trùng' : ''}
            <small className="block text-xs text-muted-foreground tabular-nums">{formatVnTime(lead.creationTime)}</small>
          </li>
        </ol>
      </section>
    </div>
  );
}
/** Drawer chi tiết Lead (thiết kế `admin/leads.html`). 404 (kể cả ngoài Showroom_Scope) → "Không tìm thấy". */
export function LeadDetailSheet({
  id,
  onOpenChange,
  onSelect,
}: {
  id: string | null;
  onOpenChange: (open: boolean) => void;
  onSelect: (id: string) => void;
}) {
  const detail = useQuery({ ...leadDetailQuery(id ?? ''), enabled: id !== null });
  const lead = detail.data;
  return (
    <Sheet open={id !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-mono">
            {lead?.referenceCode ?? 'Chi tiết lead'} {lead ? <StatusBadge status={lead.status} /> : null}
          </SheetTitle>
          <SheetDescription>{lead ? `${TYPE_LABEL[lead.type]} · ${formatVnTime(lead.creationTime)}` : <Skeleton className="inline-block h-3.5 w-40 align-middle" />}</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          {detail.error ? (
            <Alert tone="red" role="alert">
              {detail.error instanceof ApiError && detail.error.kind === 'notFound'
                ? 'Không tìm thấy lead (đã bị xóa hoặc nằm ngoài phạm vi bạn được xem).'
                : errorMessage(detail.error)}
            </Alert>
          ) : lead ? (
            <LeadDetailBody lead={lead} onSelect={onSelect} onReload={() => void detail.refetch()} />
          ) : (
            <FormSkeleton fields={5} />
          )}
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
