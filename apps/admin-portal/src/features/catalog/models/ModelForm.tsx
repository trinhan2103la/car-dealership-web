import { Button } from '@car-dealership/ui/components/button';
import { Input } from '@car-dealership/ui/components/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@car-dealership/ui/components/form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ConflictPanel } from '@/components/feedback/ConflictPanel';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { useUnsavedGuard } from '@/components/feedback/useUnsavedGuard';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import { slugFromName } from '@/lib/slug';
import type { Brand, CarModel } from '../types';
import { modelSchema, type ModelFormValues } from './modelSchema';

const FIELDS = ['brandId', 'name', 'slug', 'description', 'isFeatured', 'displayOrder'];

function toValues(m?: CarModel): ModelFormValues {
  return {
    brandId: m?.brandId ?? '',
    name: m?.name ?? '',
    slug: m?.slug ?? '',
    description: m?.description ?? '',
    isFeatured: m?.isFeatured ?? false,
    displayOrder: m?.displayOrder ?? 0,
  };
}

/** Thông tin cơ bản của CarModel. Gửi `concurrencyStamp`; 409 xung đột → ConflictPanel, giữ nguyên nội dung đang nhập. */
export function ModelForm({
  model,
  brands,
  onCreated,
}: {
  model?: CarModel;
  brands: Brand[];
  onCreated?: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  const [conflict, setConflict] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [slugTouched, setSlugTouched] = useState(false);
  const form = useForm<ModelFormValues>({ resolver: zodResolver(modelSchema), defaultValues: toValues(model) });
  const { element: guard } = useUnsavedGuard(form.formState.isDirty);

  // Bản mới tải về (sau "Tải bản mới nhất" hoặc lưu xong) → nạp lại form.
  useEffect(() => {
    form.reset(toValues(model));
    setConflict(false);
    setFormError(undefined);
    // Chỉ nạp lại khi bản ghi đổi (id/concurrencyStamp), không phải mỗi lần refetch trả object mới.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model?.id, model?.concurrencyStamp, form]);

  const mutation = useMutation({
    mutationFn: (v: ModelFormValues) => {
      const base = {
        name: v.name,
        slug: v.slug.trim().toLowerCase(),
        description: v.description || null,
        isFeatured: v.isFeatured,
        displayOrder: v.displayOrder,
      };
      return model
        ? api.put<CarModel>(`/api/admin/car-models/${model.id}`, { ...base, concurrencyStamp: model.concurrencyStamp })
        : api.post<CarModel>('/api/admin/car-models', { ...base, brandId: v.brandId });
    },
    onSuccess: (saved) => {
      notifySuccess('Đã lưu mẫu xe.');
      void queryClient.invalidateQueries({ queryKey: ['car-models'] });
      if (!model) onCreated?.(saved.id);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409 && !error.problem.field) {
        setConflict(true);
        return;
      }
      setFormError(applyFieldErrors(error, form.setError, FIELDS));
    },
  });

  const copyChanges = () => {
    void navigator.clipboard?.writeText(JSON.stringify(form.getValues(), null, 2));
    notifySuccess('Đã sao chép thay đổi của bạn.');
  };

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="flex max-w-2xl flex-col gap-4">
        {conflict && (
          <ConflictPanel
            entity="mẫu xe"
            onCopy={copyChanges}
            onReload={() => void queryClient.invalidateQueries({ queryKey: ['car-models', model?.id] })}
          />
        )}
        <FormField
          control={form.control}
          name="brandId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Hãng xe</FormLabel>
              <FormControl>
                <NativeSelect {...field} disabled={!!model} className="w-full">
                  <option value="">Chọn hãng…</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tên mẫu xe</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    if (!model && !slugTouched) form.setValue('slug', slugFromName(e.target.value));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Slug</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  onChange={(e) => {
                    setSlugTouched(true);
                    field.onChange(e);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mô tả</FormLabel>
              <FormControl>
                <Textarea rows={6} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="displayOrder"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Thứ tự hiển thị</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    value={Number.isNaN(field.value) ? '' : field.value}
                    onChange={(e) => field.onChange(e.target.value === '' ? NaN : e.target.valueAsNumber)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isFeatured"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2 self-end pb-2">
                <FormControl>
                  <input type="checkbox" className="size-4" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />
                </FormControl>
                <FormLabel>Nổi bật ở trang chủ</FormLabel>
              </FormItem>
            )}
          />
        </div>
        <div role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
          {formError}
        </div>
        <div className="flex gap-2">
          <SubmitButton pending={mutation.isPending}>Lưu</SubmitButton>
          <Button type="button" variant="outline" disabled={!form.formState.isDirty} onClick={() => form.reset(toValues(model))}>
            Hoàn tác
          </Button>
        </div>
        {guard}
      </form>
    </Form>
  );
}