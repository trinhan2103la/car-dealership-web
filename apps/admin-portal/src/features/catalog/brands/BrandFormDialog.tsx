import { Input } from '@car-dealership/ui/components/input';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@car-dealership/ui/components/form';
import { Button } from '@car-dealership/ui/components/button';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { notifySuccess } from '@/components/feedback/toast';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { api } from '@/lib/api/client';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import { slugFromName } from '@/lib/slug';
import { brandSchema, type BrandFormValues } from './brandSchema';
import type { Brand } from '../types';

const EMPTY: BrandFormValues = { name: '', slug: '', displayOrder: 0, logoKey: '' };

/** Tạo (brand = undefined) hoặc sửa Brand. Slug gợi ý từ tên khi tạo, người dùng sửa tay thì không ghi đè nữa. */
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
  const [slugTouched, setSlugTouched] = useState(false);
  const form = useForm<BrandFormValues>({
    resolver: zodResolver(brandSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    setFormError(undefined);
    setSlugTouched(false);
    form.reset(
      brand
        ? { name: brand.name, slug: brand.slug, displayOrder: brand.displayOrder, logoKey: brand.logoKey ?? '' }
        : EMPTY,
    );
  }, [open, brand, form]);

  const mutation = useMutation({
    mutationFn: (v: BrandFormValues) => {
      const body = {
        name: v.name,
        slug: v.slug.trim().toLowerCase(),
        displayOrder: v.displayOrder,
        logoKey: v.logoKey || null,
        status: brand?.status ?? 'Active',
      };
      return brand
        ? api.put(`/api/admin/brands/${brand.id}`, { ...body, concurrencyStamp: brand.concurrencyStamp })
        : api.post('/api/admin/brands', body);
    },
    onSuccess: () => {
      notifySuccess(brand ? 'Đã lưu hãng xe.' : 'Đã tạo hãng xe.');
      void queryClient.invalidateQueries({ queryKey: ['brands'] });
      onOpenChange(false);
    },
    onError: (error) => {
      const general = applyFieldErrors(error, form.setError, ['name', 'slug', 'displayOrder', 'logoKey']);
      if (general) {
        setFormError(general);
        // 409 do người khác vừa sửa: làm mới danh sách để lần mở sau có concurrencyStamp mới.
        void queryClient.invalidateQueries({ queryKey: ['brands'] });
      }
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !mutation.isPending && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{brand ? 'Sửa hãng xe' : 'Thêm hãng xe'}</DialogTitle>
          <DialogDescription>Slug dùng trong đường dẫn công khai và không phân biệt hoa thường.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tên hãng</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        if (!brand && !slugTouched) {
                          form.setValue('slug', slugFromName(e.target.value), { shouldValidate: form.formState.isSubmitted });
                        }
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
            <div role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">
              {formError}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
                Hủy
              </Button>
              <SubmitButton pending={mutation.isPending}>Lưu</SubmitButton>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
