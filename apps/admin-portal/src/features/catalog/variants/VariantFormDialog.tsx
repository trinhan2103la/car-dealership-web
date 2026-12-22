import { Button } from '@car-dealership/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@car-dealership/ui/components/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@car-dealership/ui/components/form';
import { Input } from '@car-dealership/ui/components/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { api } from '@/lib/api/client';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import { LIMITS } from '@/lib/limits';
import type { CarVariant } from '../types';
import { variantSchema, type VariantFormValues } from './variantSchema';

const EMPTY: VariantFormValues = {
  name: '', contactForPrice: false, referencePrice: '', bodyType: '', fuel: '', transmission: '', engine: '', power: '',
  seats: 5, extraSpecs: [],
};

const KEY_SPECS = [
  ['bodyType', 'Kiểu thân xe'],
  ['fuel', 'Nhiên liệu'],
  ['transmission', 'Hộp số'],
  ['engine', 'Động cơ'],
  ['power', 'Công suất'],
] as const;

export function toVariantValues(v?: CarVariant): VariantFormValues {
  if (!v) return EMPTY;
  return {
    name: v.name,
    contactForPrice: v.contactForPrice,
    referencePrice: v.referencePrice == null ? '' : String(v.referencePrice),
    bodyType: v.bodyType, fuel: v.fuel, transmission: v.transmission, engine: v.engine, power: v.power,
    seats: v.seats,
    extraSpecs: v.extraSpecs.map((s) => ({ group: s.group, name: s.name, value: s.value, unit: s.unit ?? '' })),
  };
}

export function toVariantBody(v: VariantFormValues) {
  return {
    name: v.name,
    bodyType: v.bodyType, fuel: v.fuel, transmission: v.transmission, engine: v.engine, power: v.power,
    seats: v.seats,
    contactForPrice: v.contactForPrice,
    referencePrice: v.contactForPrice ? null : Number(v.referencePrice),
    extraSpecs: v.extraSpecs.map((s) => ({ ...s, unit: s.unit || null })),
  };
}

export function VariantFormDialog({
  open,
  onOpenChange,
  carModelId,
  variant,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  carModelId: string;
  variant?: CarVariant;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string>();
  const form = useForm<VariantFormValues>({ resolver: zodResolver(variantSchema), defaultValues: EMPTY });
  const specs = useFieldArray({ control: form.control, name: 'extraSpecs' });
  const contact = form.watch('contactForPrice');

  useEffect(() => {
    if (!open) return;
    setFormError(undefined);
    form.reset(toVariantValues(variant));
  }, [open, variant, form]);

  const mutation = useMutation({
    mutationFn: (v: VariantFormValues) => {
      const body = toVariantBody(v);
      return variant
        ? api.put(`/api/admin/car-models/${carModelId}/variants/${variant.id}`, { ...body, concurrencyStamp: variant.concurrencyStamp })
        : api.post(`/api/admin/car-models/${carModelId}/variants`, body);
    },
    onSuccess: () => {
      notifySuccess('Đã lưu phiên bản.');
      void queryClient.invalidateQueries({ queryKey: ['car-models', carModelId] });
      onOpenChange(false);
    },
    onError: (error) => {
      setFormError(applyFieldErrors(error, form.setError));
      void queryClient.invalidateQueries({ queryKey: ['car-models', carModelId] });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !mutation.isPending && onOpenChange(o)}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{variant ? 'Sửa phiên bản' : 'Thêm phiên bản'}</DialogTitle>
          <DialogDescription>Cần đủ 6 thông số chính và giá hoặc "giá liên hệ" để xuất bản.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="flex flex-col gap-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Tên phiên bản</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid gap-4 sm:grid-cols-2">
              {KEY_SPECS.map(([name, label]) => (
                <FormField key={name} control={form.control} name={name} render={({ field }) => (
                  <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              ))}
              <FormField control={form.control} name="seats" render={({ field }) => (
                <FormItem>
                  <FormLabel>Số chỗ ngồi</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} value={Number.isNaN(field.value) ? '' : field.value}
                      onChange={(e) => field.onChange(e.target.value === '' ? NaN : e.target.valueAsNumber)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <FormField control={form.control} name="referencePrice" render={({ field }) => (
                <FormItem>
                  <FormLabel>Giá tham khảo (VND)</FormLabel>
                  <FormControl><Input inputMode="numeric" disabled={contact} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="contactForPrice" render={({ field }) => (
                <FormItem className="flex items-center gap-2 sm:mt-7">
                  <FormControl>
                    <input type="checkbox" className="size-4" checked={field.value}
                      onChange={(e) => {
                        field.onChange(e.target.checked);
                        if (e.target.checked) form.setValue('referencePrice', '');
                      }} />
                  </FormControl>
                  <FormLabel>Giá liên hệ</FormLabel>
                </FormItem>
              )} />
            </div>

            <fieldset className="flex flex-col gap-3 rounded-md border p-3">
              <legend className="px-1 text-sm font-medium">
                Thông số bổ sung ({specs.fields.length}/{LIMITS.extraSpecMaxCount})
              </legend>
              {specs.fields.map((f, i) => (
                <div key={f.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_6rem_auto]">
                  {(['group', 'name', 'value', 'unit'] as const).map((k) => (
                    <FormField key={k} control={form.control} name={`extraSpecs.${i}.${k}`} render={({ field }) => (
                      <FormItem>
                        <FormLabel className="sr-only">
                          {{ group: 'Nhóm', name: 'Tên', value: 'Giá trị', unit: 'Đơn vị' }[k]} (dòng {i + 1})
                        </FormLabel>
                        <FormControl>
                          <Input placeholder={{ group: 'Nhóm', name: 'Tên', value: 'Giá trị', unit: 'Đơn vị' }[k]} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => specs.remove(i)} aria-label={`Xóa thông số dòng ${i + 1}`}>
                    Xóa
                  </Button>
                </div>
              ))}
              <Button
                type="button" variant="outline" size="sm" className="self-start"
                disabled={specs.fields.length >= LIMITS.extraSpecMaxCount}
                onClick={() => specs.append({ group: '', name: '', value: '', unit: '' })}
              >
                Thêm thông số
              </Button>
              {form.formState.errors.extraSpecs?.message && (
                <p className="text-sm text-destructive">{form.formState.errors.extraSpecs.message}</p>
              )}
            </fieldset>

            <div role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">{formError}</div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>Hủy</Button>
              <SubmitButton pending={mutation.isPending}>Lưu</SubmitButton>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}