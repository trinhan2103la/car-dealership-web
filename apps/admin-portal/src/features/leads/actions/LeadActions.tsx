import { Button } from '@car-dealership/ui/components/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { Alert } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { errorMessage, fieldErrors } from '@/lib/api/problem';
import { STATUS_LABEL, type LeadDetail, type LeadStatus } from '../types';
/** Đích cần lý do 5–500 ký tự (Req 12.4). */
const NEEDS_REASON: LeadStatus[] = ['Closed', 'Spam'];
const ACTION_LABEL: Partial<Record<LeadStatus, string>> = {
  Contacted: 'Đã liên hệ',
  Closed: 'Đóng lead…',
  Spam: 'Đánh dấu Spam…',
};
/** Sau khi ghi thành công: cập nhật chi tiết bằng phản hồi và làm mới danh sách. */
function useLeadSaved(basePath: string) {
  const qc = useQueryClient();
  return (detail: LeadDetail) => {
    qc.setQueryData([basePath, 'detail', detail.id], detail);
    void qc.invalidateQueries({ queryKey: [basePath, 'list'] });
  };
}
/** Lỗi chung của thao tác: 409 → tải lại, 422 → thông báo của server, còn lại → thông báo chung. */
export function ActionError({ error, onReload }: { error: unknown; onReload: () => void }) {
  if (!error) return null;
  if (error instanceof ApiError && error.kind === 'conflict') {
    return (
      <Alert tone="amber" role="alert">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex-1">Lead vừa được người khác thay đổi. Tải lại để xem trạng thái mới nhất.</span>
          <Button size="sm" variant="outline" onClick={onReload}>
            Tải lại
          </Button>
        </div>
      </Alert>
    );
  }
  if (error instanceof ApiError && error.kind === 'validation' && Object.keys(fieldErrors(error)).length > 0) return null;
  return (
    <Alert tone="red" role="alert">
      {errorMessage(error)}
    </Alert>
  );
}
/**
 * Nút chuyển trạng thái Consultation/ShowroomContact (Req 12.1–12.7): chỉ hiện đích trong `allowedTargets`; Closed/Spam mở ô
 * lý do 5–500 ký tự. Gửi `concurrencyStamp` để 409 khi người khác đã đổi.
 */
export function LeadTransitionActions({ lead, onReload }: { lead: LeadDetail; onReload: () => void }) {
  const id = useId();
  const saved = useLeadSaved('leads');
  const [target, setTarget] = useState<LeadStatus | null>(null);
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string>();
  const mutation = useMutation({
    mutationFn: (body: { to: LeadStatus; reason?: string }) =>
      api.post<LeadDetail>(`/api/admin/leads/${lead.id}/transitions`, { ...body, concurrencyStamp: lead.concurrencyStamp }),
    onSuccess: (detail) => {
      saved(detail);
      notifySuccess(`Đã chuyển sang "${STATUS_LABEL[detail.status]}".`);
      setTarget(null);
      setReason('');
    },
  });
  if (lead.allowedTargets.length === 0) {
    return <p className="text-sm text-muted-foreground">Trạng thái kết thúc, không chuyển tiếp được.</p>;
  }
  const choose = (to: LeadStatus) => {
    mutation.reset();
    setLocalError(undefined);
    if (NEEDS_REASON.includes(to)) setTarget(to);
    else mutation.mutate({ to });
  };
  const submitReason = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      setLocalError('Lý do phải dài 5–500 ký tự.');
      return;
    }
    setLocalError(undefined);
    mutation.mutate({ to: target!, reason: trimmed });
  };
  const reasonError = localError ?? fieldErrors(mutation.error).reason;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {lead.allowedTargets.map((to) => (
          <Button
            key={to}
            size="sm"
            variant={target === to ? 'default' : 'outline'}
            className={to === 'Spam' && target !== to ? 'text-red-700' : undefined}
            disabled={mutation.isPending}
            onClick={() => choose(to)}
          >
            {ACTION_LABEL[to] ?? STATUS_LABEL[to]}
          </Button>
        ))}
      </div>
      {target ? (
        <form className="grid gap-2" onSubmit={submitReason} noValidate>
          <label htmlFor={`${id}-reason`} className="text-sm font-medium">
            Lý do {target === 'Spam' ? 'đánh dấu Spam' : 'đóng lead'} (5–500 ký tự)
          </label>
          <Textarea
            id={`${id}-reason`}
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? `${id}-reason-error` : undefined}
          />
          {reasonError ? (
            <span id={`${id}-reason-error`} className="text-sm text-red-700">
              {reasonError}
            </span>
          ) : null}
          <div className="flex gap-2">
            <SubmitButton size="sm" pending={mutation.isPending}>
              Xác nhận {STATUS_LABEL[target].toLowerCase()}
            </SubmitButton>
            <Button type="button" size="sm" variant="ghost" onClick={() => setTarget(null)}>
              Bỏ qua
            </Button>
          </div>
        </form>
      ) : null}
      <ActionError error={mutation.error} onReload={onReload} />
    </div>
  );
}
/** Ghi chú nội bộ 1–2000 ký tự (Req 12.6); thêm vào lịch sử, không đổi trạng thái. */
export function LeadNoteForm({ lead, onReload }: { lead: LeadDetail; onReload: () => void }) {
  const id = useId();
  const saved = useLeadSaved('leads');
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState<string>();
  const mutation = useMutation({
    mutationFn: (text: string) => api.post<LeadDetail>(`/api/admin/leads/${lead.id}/notes`, { note: text }),
    onSuccess: (detail) => {
      saved(detail);
      notifySuccess('Đã thêm ghi chú.');
      setNote('');
    },
  });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (trimmed.length < 1 || trimmed.length > 2000) {
      setLocalError('Ghi chú dài 1–2000 ký tự.');
      return;
    }
    setLocalError(undefined);
    mutation.mutate(trimmed);
  };
  const error = localError ?? fieldErrors(mutation.error).note;
  return (
    <form className="grid gap-2" onSubmit={submit} noValidate>
      <label htmlFor={`${id}-note`} className="sr-only">
        Ghi chú
      </label>
      <Textarea
        id={`${id}-note`}
        name="note"
        placeholder="Thêm ghi chú (1–2000 ký tự)…"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-note-error` : undefined}
      />
      {error ? (
        <span id={`${id}-note-error`} className="text-sm text-red-700">
          {error}
        </span>
      ) : null}
      <div>
        <SubmitButton size="sm" variant="outline" pending={mutation.isPending} pendingLabel="Đang thêm…">
          Thêm ghi chú
        </SubmitButton>
      </div>
      <ActionError error={mutation.error} onReload={onReload} />
    </form>
  );
}
