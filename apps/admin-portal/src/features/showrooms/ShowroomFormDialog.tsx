import { Button } from '@car-dealership/ui/components/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@car-dealership/ui/components/sheet';
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@car-dealership/ui/components/form';
import { Input } from '@car-dealership/ui/components/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { Alert } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { notifySuccess } from '@/components/feedback/toast';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import { normalizePhone } from '@/lib/phone';
import { DAYS, dayErrors, defaultHours, showroomSchema, type ShowroomFormValues } from './showroomSchema';

export interface Showroom {
  id: string;
  name: string;
  address: string;
  province: string;
  phone: string;
  email?: string | null;
  openingHours: { day: string; closed: boolean; open?: string | null; close?: string | null }[];
  latitude?: number | null;
  longitude?: number | null;
  status: 'Active' | 'Inactive';
  concurrencyStamp: string;
}

const EMPTY: ShowroomFormValues = {
  name: '', address: '', province: '', phone: '', email: '', latitude: '', longitude: '', openingHours: defaultHours(),
};

export function toShowroomValues(s?: Showroom): ShowroomFormValues {
  if (!s) return EMPTY;
  const byDay = new Map(s.openingHours.map((h) => [h.day.toLowerCase(), h]));
  return {
    name: s.name, address: s.address, province: s.province, phone: s.phone, email: s.email ?? '',
    latitude: s.latitude == null ? '' : String(s.latitude),
    longitude: s.longitude == null ? '' : String(s.longitude),
    openingHours: DAYS.map(([day]) => {
      const h = byDay.get(day);
      return { day, closed: h?.closed ?? false, open: h?.open ?? '08:00', close: h?.close ?? '18:00' };
    }),
  };
}

export function toShowroomBody(v: ShowroomFormValues, status: Showroom['status']) {
  return {
    name: v.name, address: v.address, province: v.province,
    phone: normalizePhone(v.phone),
    email: v.email.trim() || null,
    latitude: v.latitude.trim() === '' ? null : Number(v.latitude),
    longitude: v.longitude.trim() === '' ? null : Number(v.longitude),
    openingHours: v.openingHours.map((h) => ({
      day: h.day, closed: h.closed, open: h.closed ? null : h.open, close: h.closed ? null : h.close,
    })),
    status,
  };
}

/** Tách lỗi `openingHours.<ngày>` của server ra khỏi lỗi theo trường thường. */
function splitDayErrors(error: unknown): { days: Record<string, string>; rest: unknown } {
  if (!(error instanceof ApiError) || !error.problem.errors) return { days: {}, rest: error };
  const days: Record<string, string> = {};
  const others: Record<string, string[]> = {};
  for (const [k, msgs] of Object.entries(error.problem.errors)) {
    const m = /^openingHours\.(\w+)$/i.exec(k);
    if (m) days[m[1]!.toLowerCase()] = msgs.join(' ');
    else others[k] = msgs;
  }
  const hasOthers = Object.keys(others).length > 0 || Object.keys(days).length === 0;
  return { days, rest: hasOthers ? new ApiError({ ...error.problem, errors: others }, error.retryAfterSeconds) : undefined };
}

export function ShowroomFormDialog({
  open, onOpenChange, showroom,
}: { open: boolean; onOpenChange: (o: boolean) => void; showroom?: Showroom }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string>();
  const [serverDayErrors, setServerDayErrors] = useState<Record<string, string>>({});
  const [active, setActive] = useState(true);
  const [blocking, setBlocking] = useState<string>();
  const form = useForm<ShowroomFormValues>({ resolver: zodResolver(showroomSchema), defaultValues: EMPTY });
  const hours = form.watch('openingHours');
  const [submitted, setSubmitted] = useState(false);
  const localDayErrors = submitted ? dayErrors(hours) : {};
  const errorsByDay = { ...serverDayErrors, ...localDayErrors };

  useEffect(() => {
    if (!open) return;
    setFormError(undefined);
    setServerDayErrors({});
    setSubmitted(false);
    setActive(showroom ? showroom.status === 'Active' : true);
    setBlocking(undefined);
    form.reset(toShowroomValues(showroom));
  }, [open, showroom, form]);

  const mutation = useMutation({
    mutationFn: (v: ShowroomFormValues) => {
      const body = toShowroomBody(v, showroom?.status ?? 'Active');
      return showroom
        ? api.put(`/api/admin/showrooms/${showroom.id}`, { ...body, concurrencyStamp: showroom.concurrencyStamp })
        : api.post('/api/admin/showrooms', body);
    },
    onSuccess: () => {
      notifySuccess('Đã lưu showroom.');
      void queryClient.invalidateQueries({ queryKey: ['showrooms'] });
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422) {
        const n = error.problem.upcomingTestDriveCount;
        setBlocking(n ? `Không thể chuyển sang Ngưng khi còn ${n} lịch lái thử sắp tới.` : error.problem.title);
        void queryClient.invalidateQueries({ queryKey: ['showrooms'] });
        return;
      }
      const { days, rest } = splitDayErrors(error);
      setServerDayErrors(days);
      setFormError(rest ? applyFieldErrors(rest, form.setError) : undefined);
      void queryClient.invalidateQueries({ queryKey: ['showrooms'] });
    },
  });

  const submit = form.handleSubmit((v) => {
    setSubmitted(true);
    if (Object.keys(dayErrors(v.openingHours)).length) return;
    mutation.mutate(v);
  }, () => setSubmitted(true));

  const text = (name: 'name' | 'address' | 'province' | 'phone' | 'email' | 'latitude' | 'longitude', label: string, extra?: object) => (
    <FormField control={form.control} name={name} render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl><Input {...field} {...extra} /></FormControl>
        <FormMessage />
      </FormItem>
    )} />
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !mutation.isPending && onOpenChange(o)}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-[560px]">
        <SheetHeader className="border-b p-5">
          <SheetTitle>{showroom ? 'Sửa showroom' : 'Thêm showroom'}</SheetTitle>
          <SheetDescription>Giờ mở cửa là giờ địa phương của showroom.</SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form noValidate onSubmit={submit} className="flex flex-col gap-[18px] p-5">
            {text('name', 'Tên showroom')}
            {text('address', 'Địa chỉ')}
            <div className="grid gap-4 sm:grid-cols-2">
              {text('province', 'Tỉnh/Thành')}
              {text('phone', 'Số điện thoại', { inputMode: 'tel' })}
              {text('email', 'Email (tùy chọn)', { type: 'email' })}
              <div className="grid grid-cols-2 gap-2">
                {text('latitude', 'Vĩ độ', { inputMode: 'decimal' })}
                {text('longitude', 'Kinh độ', { inputMode: 'decimal' })}
              </div>
            </div>
            <fieldset className="flex flex-col gap-2 rounded-md border p-3">
              <legend className="px-1 text-sm font-medium">Giờ mở cửa</legend>
              {DAYS.map(([day, label], i) => (
                <div key={day} className="flex flex-wrap items-center gap-3">
                  <span className="w-20 text-sm">{label}</span>
                  <label className="flex items-center gap-1 text-sm">
                    <input type="checkbox" className="size-4" aria-label={`${label}: đóng cửa cả ngày`}
                      checked={hours[i]?.closed ?? false}
                      onChange={(e) => form.setValue(`openingHours.${i}.closed`, e.target.checked, { shouldDirty: true })} />
                    Đóng cửa
                  </label>
                  <Input type="time" aria-label={`${label}: giờ mở`} className="w-32" disabled={hours[i]?.closed}
                    value={hours[i]?.open ?? ''} onChange={(e) => form.setValue(`openingHours.${i}.open`, e.target.value, { shouldDirty: true })} />
                  <Input type="time" aria-label={`${label}: giờ đóng`} className="w-32" disabled={hours[i]?.closed}
                    value={hours[i]?.close ?? ''} onChange={(e) => form.setValue(`openingHours.${i}.close`, e.target.value, { shouldDirty: true })} />
                  {errorsByDay[day] && <span role="alert" className="text-sm text-destructive">{errorsByDay[day]}</span>}
                </div>
              ))}
            </fieldset>
            <Switch label="Hoạt động" checked={active} onChange={(e) => setActive(e.target.checked)} />
            {blocking && <Alert tone="amber">{blocking}</Alert>}
            <div role="alert" aria-live="polite" className="min-h-0 text-sm text-destructive">{formError}</div>
            <SheetFooter className="flex-row justify-end gap-2 border-t px-0 pb-0 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>Hủy</Button>
              <SubmitButton pending={mutation.isPending}>Lưu</SubmitButton>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}