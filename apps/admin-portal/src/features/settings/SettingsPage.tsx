import { Button } from '@car-dealership/ui/components/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@car-dealership/ui/components/form';
import { Input } from '@car-dealership/ui/components/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { ConflictPanel } from '@/components/feedback/ConflictPanel';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { useUnsavedGuard } from '@/components/feedback/useUnsavedGuard';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/problem';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import {
  SETTINGS_LIMITS, settingsSchema, toFormValues, toRequestValues,
  type SettingsFormValues, type SiteSettingsResponse,
} from './settingsSchema';

const KEY = ['settings', 'site'] as const;

type TextKey = 'logo' | 'favicon' | 'homeTitle' | 'hotline' | 'contactEmail' | 'companyAddress' | 'seoTitle';

export function SettingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: ({ signal }) => api.get<SiteSettingsResponse>('/api/admin/settings', signal) });
  const [conflict, setConflict] = useState(false);
  const [formError, setFormError] = useState<string>();
  const form = useForm<SettingsFormValues>({ resolver: zodResolver(settingsSchema), defaultValues: toFormValues() });
  const banners = useFieldArray({ control: form.control, name: 'banners' });
  const socials = useFieldArray({ control: form.control, name: 'socialLinks' });
  const { element: guard } = useUnsavedGuard(form.formState.isDirty);

  useEffect(() => {
    if (query.data) {
      form.reset(toFormValues(query.data.values));
      setConflict(false);
      setFormError(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data?.concurrencyStamp]);

  const save = useMutation({
    mutationFn: (v: SettingsFormValues) =>
      api.put('/api/admin/settings', { values: toRequestValues(v), concurrencyStamp: query.data?.concurrencyStamp }),
    onSuccess: () => {
      notifySuccess('Đã lưu cấu hình. Website cập nhật trong vòng 60 giây.');
      void queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) setConflict(true);
      else setFormError(applyFieldErrors(error, form.setError));
    },
  });

  const copy = () => {
    void navigator.clipboard?.writeText(JSON.stringify(form.getValues(), null, 2));
    notifySuccess('Đã sao chép thay đổi của bạn.');
  };

  const field = (name: TextKey, label: string, opts: { textarea?: boolean; type?: string } = {}) => (
    <FormField control={form.control} name={name} render={({ field: f }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl>{opts.textarea ? <Textarea rows={3} {...f} /> : <Input type={opts.type} {...f} />}</FormControl>
        <FormMessage />
      </FormItem>
    )} />
  );

  if (query.error) return <p role="alert" className="text-sm text-destructive">{errorMessage(query.error)}</p>;
  if (!query.data) return <p className="text-muted-foreground">Đang tải…</p>;

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Cấu hình website</h1>
      <p className="text-sm text-muted-foreground">Lưu toàn bộ hoặc không lưu gì: nếu một khóa sai, không khóa nào được lưu.</p>
      {conflict && <ConflictPanel entity="cấu hình" onCopy={copy} onReload={() => void queryClient.invalidateQueries({ queryKey: KEY })} reloading={query.isFetching} />}
      <Form {...form}>
        <form noValidate onSubmit={form.handleSubmit((v) => { setFormError(undefined); save.mutate(v); })} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {field('logo', 'Logo (URL https)')}
            {field('favicon', 'Favicon (URL https)')}
            {field('hotline', 'Hotline', { type: 'tel' })}
            {field('contactEmail', 'Email liên hệ', { type: 'email' })}
          </div>
          {field('companyAddress', 'Địa chỉ công ty')}
          {field('homeTitle', 'Tiêu đề trang chủ')}
          <FormField control={form.control} name="homeDescription" render={({ field: f }) => (
            <FormItem><FormLabel>Mô tả trang chủ</FormLabel><FormControl><Textarea rows={3} {...f} /></FormControl><FormMessage /></FormItem>
          )} />
          {field('seoTitle', `Tiêu đề SEO (tối đa ${SETTINGS_LIMITS.seoTitle})`)}
          <FormField control={form.control} name="seoDescription" render={({ field: f }) => (
            <FormItem><FormLabel>{`Mô tả SEO (tối đa ${SETTINGS_LIMITS.seoDescription})`}</FormLabel><FormControl><Textarea rows={2} {...f} /></FormControl><FormMessage /></FormItem>
          )} />

          <fieldset className="flex flex-col gap-3 rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">Banner ({banners.fields.length}/{SETTINGS_LIMITS.bannersMax})</legend>
            {banners.fields.map((b, i) => (
              <div key={b.id} className="grid gap-2 sm:grid-cols-[2fr_1fr_2fr_auto]">
                {(['imageUrl', 'title', 'linkUrl'] as const).map((k) => (
                  <FormField key={k} control={form.control} name={`banners.${i}.${k}`} render={({ field: f }) => (
                    <FormItem>
                      <FormLabel className="sr-only">{{ imageUrl: 'URL ảnh', title: 'Tiêu đề', linkUrl: 'Liên kết' }[k]} (banner {i + 1})</FormLabel>
                      <FormControl><Input placeholder={{ imageUrl: 'URL ảnh https', title: 'Tiêu đề', linkUrl: 'Liên kết https' }[k]} {...f} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => banners.remove(i)} aria-label={`Xóa banner ${i + 1}`}>Xóa</Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="self-start" disabled={banners.fields.length >= SETTINGS_LIMITS.bannersMax}
              onClick={() => banners.append({ imageUrl: '', title: '', linkUrl: '' })}>Thêm banner</Button>
          </fieldset>

          <fieldset className="flex flex-col gap-3 rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">Mạng xã hội ({socials.fields.length}/{SETTINGS_LIMITS.socialLinksMax})</legend>
            {socials.fields.map((s, i) => (
              <div key={s.id} className="grid gap-2 sm:grid-cols-[1fr_3fr_auto]">
                {(['network', 'url'] as const).map((k) => (
                  <FormField key={k} control={form.control} name={`socialLinks.${i}.${k}`} render={({ field: f }) => (
                    <FormItem>
                      <FormLabel className="sr-only">{{ network: 'Mạng', url: 'URL' }[k]} (liên kết {i + 1})</FormLabel>
                      <FormControl><Input placeholder={{ network: 'Facebook', url: 'URL https' }[k]} {...f} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => socials.remove(i)} aria-label={`Xóa liên kết ${i + 1}`}>Xóa</Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="self-start" disabled={socials.fields.length >= SETTINGS_LIMITS.socialLinksMax}
              onClick={() => socials.append({ network: '', url: '' })}>Thêm liên kết</Button>
          </fieldset>

          <div role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">{formError}</div>
          <div className="flex gap-2">
            <SubmitButton pending={save.isPending}>Lưu cấu hình</SubmitButton>
            <Button type="button" variant="outline" disabled={!form.formState.isDirty} onClick={() => form.reset(toFormValues(query.data.values))}>Hoàn tác</Button>
          </div>
          {guard}
        </form>
      </Form>
    </div>
  );
}