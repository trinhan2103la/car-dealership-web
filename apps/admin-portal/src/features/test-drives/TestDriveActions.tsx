import { Button } from '@car-dealership/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@car-dealership/ui/components/dialog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useState } from 'react';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api/client';
import { fieldErrors } from '@/lib/api/problem';
import { ActionError } from '../leads/actions/LeadActions';
import {
  formatVnTime,
  localToVnIso,
  vnIsoToLocal,
  type CancelSource,
  type LeadDetail,
  type LeadListItem,
  type LeadStatus,
} from '../leads/types';
type OpeningDay = { day: string; closed: boolean; open?: string | null; close?: string | null };
const DAY_LABEL: Record<string, string> = {
  monday: 'T2', tuesday: 'T3', wednesday: 'T4', thursday: 'T5', friday: 'T6', saturday: 'T7', sunday: 'CN',
};
function hoursHint(hours?: readonly OpeningDay[]): string {
  if (!hours?.length) return 'Phải ở tương lai và nằm trong giờ mở cửa của showroom.';
  const text = hours
    .map((h) => `${DAY_LABEL[h.day.toLowerCase()] ?? h.day} ${h.closed || !h.open ? 'nghỉ' : `${h.open}–${h.close}`}`)
    .join(', ');
  return `Phải ở tương lai và nằm trong giờ mở cửa: ${text}.`;
}
function useTransition(item: LeadListItem, onDone: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { to: LeadStatus; confirmedSlotAt?: string; reason?: string; cancelSource?: CancelSource }) =>
      api.post<LeadDetail>(`/api/admin/test-drives/${item.id}/transitions`, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['test-drives', 'list'] });
      void qc.invalidateQueries({ queryKey: ['leads'] });
      onDone();
    },
  });
}
/** Xác nhận lịch: chọn ngày giờ (giờ Việt Nam, gửi `+07:00`) ở tương lai và trong giờ mở cửa (Req 13.3, 13.4). */
export function ConfirmTestDriveDialog({
  item,
  openingHours,
  onClose,
}: {
  item: LeadListItem | null;
  openingHours?: readonly OpeningDay[];
  onClose: () => void;
}) {
  const id = useId();
  const [slot, setSlot] = useState('');
  const [localError, setLocalError] = useState<string>();
  const mutation = useTransition(item ?? ({ id: '' } as LeadListItem), () => {
    notifySuccess('Đã xác nhận lịch lái thử.');
    onClose();
  });
  useEffect(() => {
    if (item) {
      setSlot(vnIsoToLocal(item.preferredAt));
      setLocalError(undefined);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const iso = localToVnIso(slot);
    if (!iso) {
      setLocalError('Chọn thời điểm xác nhận.');
      return;
    }
    if (Date.parse(iso) <= Date.now()) {
      setLocalError('Thời điểm xác nhận phải ở tương lai.');
      return;
    }
    setLocalError(undefined);
    mutation.mutate({ to: 'Confirmed', confirmedSlotAt: iso });
  };
  const error = localError ?? fieldErrors(mutation.error).confirmedSlotAt;
  return (
    <Dialog open={item !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Xác nhận lịch lái thử</DialogTitle>
            <DialogDescription>
              {item?.fullName} · khách mong muốn {formatVnTime(item?.preferredAt)}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-slot`} className="text-sm font-medium">
              Thời điểm xác nhận (giờ Việt Nam)
            </label>
            <input
              id={`${id}-slot`}
              name="confirmedSlotAt"
              type="datetime-local"
              // Bấm vào bất kỳ đâu trong ô cũng mở lịch, không chỉ icon.
              onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* trình duyệt không cho mở */ } }}
              className="h-9 rounded-md border bg-background px-3 text-sm tabular-nums"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
            />
            <span id={`${id}-hint`} className="text-xs text-muted-foreground">
              {hoursHint(openingHours)}
            </span>
            {error ? (
              <span id={`${id}-error`} className="text-sm text-red-700">
                {error}
              </span>
            ) : null}
          </div>
          <ActionError error={mutation.error} onReload={onClose} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <SubmitButton pending={mutation.isPending}>Xác nhận lịch</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
/** Hủy lịch: lý do 1–500 ký tự + nguồn hủy Khách hàng/Showroom (Req 13.6). */
export function CancelTestDriveDialog({ item, onClose }: { item: LeadListItem | null; onClose: () => void }) {
  const id = useId();
  const [reason, setReason] = useState('');
  const [source, setSource] = useState<CancelSource | ''>('');
  const [errors, setErrors] = useState<{ reason?: string; cancelSource?: string }>({});
  const mutation = useTransition(item ?? ({ id: '' } as LeadListItem), () => {
    notifySuccess('Đã hủy lịch lái thử.');
    onClose();
  });
  useEffect(() => {
    if (item) {
      setReason('');
      setSource('');
      setErrors({});
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    const trimmed = reason.trim();
    if (trimmed.length < 1 || trimmed.length > 500) next.reason = 'Lý do hủy dài 1–500 ký tự.';
    if (!source) next.cancelSource = 'Chọn nguồn hủy.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    mutation.mutate({ to: 'Cancelled', reason: trimmed, cancelSource: source as CancelSource });
  };
  const server = fieldErrors(mutation.error);
  const reasonError = errors.reason ?? server.reason;
  const sourceError = errors.cancelSource ?? server.cancelSource;
  return (
    <Dialog open={item !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Hủy lịch lái thử</DialogTitle>
            <DialogDescription>{item?.fullName}</DialogDescription>
          </DialogHeader>
          <fieldset className="grid gap-1.5" aria-describedby={sourceError ? `${id}-source-error` : undefined}>
            <legend className="mb-1 text-sm font-medium">Nguồn hủy</legend>
            <div className="flex gap-4 text-sm">
              {(
                [
                  ['Customer', 'Khách hàng'],
                  ['Showroom', 'Showroom'],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2">
                  <input type="radio" name="cancelSource" value={value} checked={source === value} onChange={() => setSource(value)} />
                  {label}
                </label>
              ))}
            </div>
            {sourceError ? (
              <span id={`${id}-source-error`} className="text-sm text-red-700">
                {sourceError}
              </span>
            ) : null}
          </fieldset>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-reason`} className="text-sm font-medium">
              Lý do hủy (1–500 ký tự)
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
          </div>
          <ActionError error={mutation.error} onReload={onClose} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Quay lại
            </Button>
            <SubmitButton variant="destructive" pending={mutation.isPending} pendingLabel="Đang hủy…">
              Hủy lịch
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
/** Hoàn thành lịch (Req 13.5): Core từ chối nếu chưa tới giờ đã xác nhận (422). */
export function CompleteTestDriveButton({ item, onError }: { item: LeadListItem; onError: (error: unknown) => void }) {
  const mutation = useTransition(item, () => notifySuccess('Đã đánh dấu hoàn thành.'));
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={mutation.isPending}
      onClick={() => mutation.mutate({ to: 'Completed' }, { onError })}
    >
      Hoàn thành
    </Button>
  );
}
