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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@car-dealership/ui/components/sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { Alert } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import { slugFromName } from '@/lib/slug';
import { brandSchema, type BrandFormValues } from './brandSchema';
import type { Brand } from '../types';

const EMPTY: BrandFormValues = { name: '', slug: '', displayOrder: 0, logoKey: '', active: true };

/** Ngăn kéo tạo/sửa Brand (theo thiết kế). Slug gợi ý từ tên khi tạo; đổi "Hoạt động" gửi sang endpoint đổi trạng thái. */
export function BrandFormDialog({
  open,
  onOpenChange,
  brand,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brand?: Brand;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string>();
  const [blocking, setBlocking] = useState<string>();
  const [slugTouched, setSlugTouched] = useState(false);
  const form = useForm<BrandFormValues>({ resolver: zodResolver(brandSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    setFormError(undefined);
    setBlocking(undefined);
    setSlugTouched(false);
    form.reset(
      brand
        ? {
            name: brand.name,
            slug: brand.slug,
            displayOrder: brand.displayOrder,
            logoKey: brand.logoKey ?? '',
            active: brand.status === 'Active',
          }
        : EMPTY,
    );
  }, [open, brand, form]);

  const mutation = useMutation({
    mutationFn: async (v: BrandFormValues) => {
      const status = v.active ? 'Active' : 'Inactive';
      const body = {
        name: v.name,
        slug: v.slug.trim().toLowerCase(),
        displayOrder: v.displayOrder,
        logoKey: v.logoKey || null,
        status: brand?.status ?? status,
      };
      if (!brand) return api.post('/api/admin/brands', { ...body, status });
      const saved = await api.put<Brand | undefined>(`/api/admin/brands/${brand.id}`, {
        ...body,
        concurrencyStamp: brand.concurrencyStamp,
      });
      if (status !== brand.status) {
        await api.post(`/api/admin/brands/${brand.id}/status`, {
          status,
          concurrencyStamp: saved?.concurrencyStamp ?? brand.concurrencyStamp,
        });
      }
      return saved;
    },
    onSuccess: () => {
      notifySuccess(brand ? 'Đã lưu hãng xe.' : 'Đã tạo hãng xe.');
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
      onOpenChange(false);
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
      // 422: còn mẫu xe đã xuất bản → nêu tên các mẫu cần ẩn trước (Req 7.5).
      if (error instanceof ApiError && error.status === 422) {
        const names = error.problem.items?.map((i) => i.name).join(', ');
        setBlocking(
          `Không thể chuyển sang Ngưng khi còn xe đang Xuất bản.${names ? ` Cần ẩn trước: ${names}.` : ''}`,
        );
        return;
      }
      setFormError(applyFieldErrors(error, form.setError, ['name', 'slug', 'displayOrder', 'logoKey']));
    },
  });

  return (
    <Sheet open={open} onOpenChange={(o) => !mutation.isPending && onOpenChange(o)}>
      <SheetContent className="w-full gap-0 sm:max-w-[560px]">
        <SheetHeader className="border-b p-5">
          <SheetTitle className="text-lg">{brand ? 'Sửa thương hiệu' : 'Thêm thương hiệu'}</SheetTitle>
          <SheetDescription>Tên và slug không được trùng (không phân biệt hoa thường).</SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex flex-1 flex-col gap-[18px] overflow-y-auto p-5">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Tên thương hiệu<span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        maxLength={100}
                        onChange={(e) => {
                          field.onChange(e);
                          if (!brand && !slugTouched) {
                            form.setValue('slug', slugFromName(e.target.value), { shouldValidate: form.formState.isSubmitted });
                          }
                        }}
                      />
                    </FormControl>
                    <FormDescription>1–100 ký tự</FormDescription>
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
                      Slug<span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className="font-mono text-[13px]"
                        onChange={(e) => {
                          setSlugTouched(true);
                          field.onChange(e);
                        }}
                      />
                    </FormControl>
                    <FormDescription>Chỉ gồm a-z, 0-9 và dấu "-".</FormDescription>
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
                        inputMode="numeric"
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
                name="logoKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Khóa logo (tùy chọn)</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trạng thái</FormLabel>
                    <Switch label="Hoạt động" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />
                  </FormItem>
                )}
              />
              {blocking && <Alert tone="amber">{blocking}</Alert>}
              <div role="alert" aria-live="polite" className="min-h-0 text-sm text-destructive">
                {formError}
              </div>
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
                Hủy
              </Button>
              <SubmitButton pending={mutation.isPending}>Lưu</SubmitButton>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}