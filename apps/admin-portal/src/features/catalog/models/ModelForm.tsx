import { Button } from '@car-dealership/ui/components/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@car-dealership/ui/components/form';
import { Input } from '@car-dealership/ui/components/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ConflictPanel } from '@/components/feedback/ConflictPanel';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { useUnsavedGuard } from '@/components/feedback/useUnsavedGuard';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import { LIMITS } from '@/lib/limits';
import { slugFromName } from '@/lib/slug';
import type { Brand, CarModel } from '../types';
import { modelSchema, type ModelFormValues } from './modelSchema';

const FIELDS = [
  'brandId',
  'name',
  'slug',
  'description',
  'isFeatured',
  'displayOrder',
];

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

const Req = () => <span className="text-destructive">*</span>;

/**
 * Tab "Thông tin chung" của CarModel (theo thiết kế: thẻ "Thông tin cơ bản", lưới 2 cột, savebar dính đáy).
 * Gửi `concurrencyStamp`; 409 xung đột → ConflictPanel, giữ nguyên nội dung đang nhập.
 */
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
  const form = useForm<ModelFormValues>({
    resolver: zodResolver(modelSchema),
    defaultValues: toValues(model),
  });
  const { element: guard } = useUnsavedGuard(form.formState.isDirty);
  const description = form.watch('description');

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
        ? api.put<CarModel>(`/api/admin/car-models/${model.id}`, {
            ...base,
            concurrencyStamp: model.concurrencyStamp,
          })
        : api.post<CarModel>('/api/admin/car-models', {
            ...base,
            brandId: v.brandId,
          });
    },
    onSuccess: (saved) => {
      notifySuccess('Đã lưu mẫu xe.');
      void queryClient.invalidateQueries({ queryKey: ['car-models'] });
      if (!model) onCreated?.(saved.id);
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        error.status === 409 &&
        !error.problem.field
      ) {
        setConflict(true);
        return;
      }
      setFormError(applyFieldErrors(error, form.setError, FIELDS));
    },
  });

  const copyChanges = () => {
    void navigator.clipboard?.writeText(
      JSON.stringify(form.getValues(), null, 2),
    );
    notifySuccess('Đã sao chép thay đổi của bạn.');
  };
  const dirty = form.formState.isDirty;

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
        className="grid gap-4"
      >
        {conflict && (
          <ConflictPanel
            entity="mẫu xe"
            onCopy={copyChanges}
            onReload={() =>
              void queryClient.invalidateQueries({
                queryKey: ['car-models', model?.id],
              })
            }
          />
        )}

        <section className="grid gap-4 rounded-[14px] border bg-card p-5 shadow-sm">
          <h2 className="text-[15px] font-bold">Thông tin cơ bản</h2>
          <div className="grid gap-x-4 gap-y-3.5 md:grid-cols-2">
            <FormField
              control={form.control}
              name="brandId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Hãng xe <Req />
                  </FormLabel>
                  <FormControl>
                    <NativeSelect
                      {...field}
                      disabled={!!model}
                      className="h-[42px] w-full"
                    >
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
                  <FormLabel>
                    Tên mẫu xe <Req />
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      maxLength={100}
                      className="h-[42px]"
                      onChange={(e) => {
                        field.onChange(e);
                        if (!model && !slugTouched)
                          form.setValue('slug', slugFromName(e.target.value));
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
                  <FormLabel>
                    Slug <Req />
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className="h-[42px] font-mono text-[13px]"
                      onChange={(e) => {
                        setSlugTouched(true);
                        field.onChange(e);
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Đổi slug của xe đã xuất bản sẽ tự tạo chuyển hướng 301 từ
                    slug cũ.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="displayOrder"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thứ tự hiển thị</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      max={9999}
                      className="h-[42px] tabular-nums"
                      {...field}
                      value={Number.isNaN(field.value) ? '' : field.value}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === '' ? NaN : e.target.valueAsNumber,
                        )
                      }
                    />
                  </FormControl>
                  <FormDescription>0–9999. Nhỏ hơn hiện trước.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mô tả</FormLabel>
                <FormControl>
                  <Textarea className="min-h-[140px]" {...field} />
                </FormControl>
                <div className="flex justify-between text-[13px] text-muted-foreground">
                  <span>Cần 50–5000 ký tự để xuất bản.</span>
                  <span className="tabular-nums">
                    {description.length} / {LIMITS.descriptionMax}
                  </span>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isFeatured"
            render={({ field }) => (
              <Switch
                label="Xe nổi bật"
                hint="Hiện ở trang chủ (tối đa 8 xe, theo thứ tự hiển thị)."
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
              />
            )}
          />
          <div
            role="alert"
            aria-live="polite"
            className="min-h-0 text-sm text-destructive"
          >
            {formError}
          </div>
        </section>

        <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-2.5 border-t bg-white/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-amber-700">
            {dirty && (
              <>
                <AlertTriangle className="size-4" aria-hidden /> Có thay đổi
                chưa lưu — rời trang sẽ được cảnh báo
              </>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!dirty}
              onClick={() => form.reset(toValues(model))}
            >
              Hoàn tác
            </Button>
            <SubmitButton pending={mutation.isPending}>Lưu</SubmitButton>
          </div>
        </div>
        {guard}
      </form>
    </Form>
  );
}
