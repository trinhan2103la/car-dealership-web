import { Button } from '@car-dealership/ui/components/button';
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Plus } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { ConflictPanel } from '@/components/feedback/ConflictPanel';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { useUnsavedGuard } from '@/components/feedback/useUnsavedGuard';
import { PageHeader } from '@/components/PageHeader';
import { SectionTitle } from '@/components/ui/section-title';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/problem';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import { FormSkeleton } from '@/components/feedback/loading';
import {
  SETTINGS_LIMITS,
  settingsSchema,
  toFormValues,
  toRequestValues,
  type SettingsFormValues,
  type SiteSettingsResponse,
} from './settingsSchema';

const KEY = ['settings', 'site'] as const;

type TextKey =
  | 'logo'
  | 'favicon'
  | 'homeTitle'
  | 'hotline'
  | 'contactEmail'
  | 'companyAddress'
  | 'seoTitle';

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 rounded-[14px] border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const Counter = ({ value, max }: { value: string; max: number }) => (
  <span className="block text-right text-[13px] tabular-nums text-muted-foreground">
    {value.length} / {max}
  </span>
);

export function SettingsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) =>
      api.get<SiteSettingsResponse>('/api/admin/settings', signal),
  });
  const [conflict, setConflict] = useState(false);
  const [formError, setFormError] = useState<string>();
  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: toFormValues(),
  });
  const banners = useFieldArray({ control: form.control, name: 'banners' });
  const socials = useFieldArray({ control: form.control, name: 'socialLinks' });
  const { element: guard } = useUnsavedGuard(form.formState.isDirty);
  const [homeTitle, homeDescription, seoTitle, seoDescription] = form.watch([
    'homeTitle',
    'homeDescription',
    'seoTitle',
    'seoDescription',
  ]);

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
      api.put('/api/admin/settings', {
        values: toRequestValues(v),
        concurrencyStamp: query.data?.concurrencyStamp,
      }),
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
    void navigator.clipboard?.writeText(
      JSON.stringify(form.getValues(), null, 2),
    );
    notifySuccess('Đã sao chép thay đổi của bạn.');
  };

  const field = (
    name: TextKey,
    label: string,
    opts: { textarea?: boolean; type?: string } = {},
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field: f }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {opts.textarea ? (
              <Textarea rows={3} {...f} />
            ) : (
              <Input type={opts.type} className="h-[42px]" {...f} />
            )}
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  if (query.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {errorMessage(query.error)}
      </p>
    );
  if (!query.data) return <FormSkeleton fields={6} />;

  const dirty = form.formState.isDirty;
  const invalid = Object.keys(form.formState.errors).length;

  return (
    <>
      <PageHeader
        title="Cấu hình website"
        description="Website_Setting hiển thị công khai. Thay đổi hiện trên website trong ≤ 60 giây. Lưu toàn bộ hoặc không lưu gì. Không nhập mật khẩu, khóa API hay chuỗi kết nối vào đây."
      />
      {conflict && (
        <ConflictPanel
          entity="cấu hình"
          onCopy={copy}
          onReload={() => void queryClient.invalidateQueries({ queryKey: KEY })}
          reloading={query.isFetching}
        />
      )}
      <Form {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit((v) => {
            setFormError(undefined);
            save.mutate(v);
          })}
          className="grid gap-4"
        >
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
            <div className="grid min-w-0 gap-4">
              <Card title="Nhận diện">
                <div className="grid gap-4 md:grid-cols-2">
                  {field('logo', 'Logo (URL https)')}
                  {field('favicon', 'Favicon (URL https)')}
                </div>
              </Card>

              <Card
                title={`Banner trang chủ (${banners.fields.length}/${SETTINGS_LIMITS.bannersMax})`}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      banners.fields.length >= SETTINGS_LIMITS.bannersMax
                    }
                    onClick={() =>
                      banners.append({ imageUrl: '', title: '', linkUrl: '' })
                    }
                  >
                    <Plus className="size-4" aria-hidden /> Thêm banner
                  </Button>
                }
              >
                <div className="grid gap-2.5">
                  {banners.fields.map((b, i) => (
                    <div
                      key={b.id}
                      className="grid gap-2 rounded-[14px] border bg-card p-2.5 sm:grid-cols-[2fr_1fr_2fr_auto]"
                    >
                      {(['imageUrl', 'title', 'linkUrl'] as const).map((k) => (
                        <FormField
                          key={k}
                          control={form.control}
                          name={`banners.${i}.${k}`}
                          render={({ field: f }) => (
                            <FormItem>
                              <FormLabel className="sr-only">
                                {
                                  {
                                    imageUrl: 'URL ảnh',
                                    title: 'Tiêu đề',
                                    linkUrl: 'Liên kết',
                                  }[k]
                                }{' '}
                                (banner {i + 1})
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={
                                    {
                                      imageUrl: 'URL ảnh https',
                                      title: 'Tiêu đề',
                                      linkUrl: 'Liên kết https',
                                    }[k]
                                  }
                                  {...f}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => banners.remove(i)}
                        aria-label={`Xóa banner ${i + 1}`}
                      >
                        Xóa
                      </Button>
                    </div>
                  ))}
                </div>
                <p className="text-[13px] text-muted-foreground">
                  Không có banner → khu vực banner bị ẩn trên trang chủ.
                </p>
              </Card>

              <Card title="Nội dung trang chủ">
                {field('homeTitle', 'Tiêu đề trang chủ')}
                <Counter value={homeTitle} max={SETTINGS_LIMITS.homeTitle} />
                <FormField
                  control={form.control}
                  name="homeDescription"
                  render={({ field: f }) => (
                    <FormItem>
                      <FormLabel>Mô tả trang chủ</FormLabel>
                      <FormControl>
                        <Textarea rows={3} {...f} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Counter
                  value={homeDescription}
                  max={SETTINGS_LIMITS.homeDescription}
                />
              </Card>

              <Card title="Liên hệ">
                <div className="grid gap-4 md:grid-cols-2">
                  {field('hotline', 'Hotline', { type: 'tel' })}
                  {field('contactEmail', 'Email liên hệ', { type: 'email' })}
                </div>
                {field('companyAddress', 'Địa chỉ công ty')}
              </Card>

              <Card
                title={`Mạng xã hội (${socials.fields.length}/${SETTINGS_LIMITS.socialLinksMax})`}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      socials.fields.length >= SETTINGS_LIMITS.socialLinksMax
                    }
                    onClick={() => socials.append({ network: '', url: '' })}
                  >
                    <Plus className="size-4" aria-hidden /> Thêm liên kết
                  </Button>
                }
              >
                <div className="grid gap-2.5">
                  {socials.fields.map((s, i) => (
                    <div
                      key={s.id}
                      className="grid gap-2 sm:grid-cols-[1fr_3fr_auto]"
                    >
                      {(['network', 'url'] as const).map((k) => (
                        <FormField
                          key={k}
                          control={form.control}
                          name={`socialLinks.${i}.${k}`}
                          render={({ field: f }) => (
                            <FormItem>
                              <FormLabel className="sr-only">
                                {{ network: 'Mạng', url: 'URL' }[k]} (liên kết{' '}
                                {i + 1})
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={
                                    { network: 'Facebook', url: 'URL https' }[k]
                                  }
                                  {...f}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => socials.remove(i)}
                        aria-label={`Xóa liên kết ${i + 1}`}
                      >
                        Xóa
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="SEO mặc định">
                {field(
                  'seoTitle',
                  `Tiêu đề SEO (tối đa ${SETTINGS_LIMITS.seoTitle})`,
                )}
                <Counter value={seoTitle} max={SETTINGS_LIMITS.seoTitle} />
                <FormField
                  control={form.control}
                  name="seoDescription"
                  render={({ field: f }) => (
                    <FormItem>
                      <FormLabel>{`Mô tả SEO (tối đa ${SETTINGS_LIMITS.seoDescription})`}</FormLabel>
                      <FormControl>
                        <Textarea className="min-h-[70px]" rows={2} {...f} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Counter
                  value={seoDescription}
                  max={SETTINGS_LIMITS.seoDescription}
                />
              </Card>
            </div>

            <aside
              aria-label="Xem trước"
              className="grid gap-4 xl:sticky xl:top-[76px]"
            >
              <section className="grid gap-2.5 rounded-[14px] border bg-card p-5 shadow-sm">
                <SectionTitle>Xem trước kết quả tìm kiếm</SectionTitle>
                <div className="rounded-[10px] border p-3">
                  <div className="text-[17px] text-[#1a0dab]">
                    {seoTitle || 'Tiêu đề SEO'}
                  </div>
                  <div className="text-[13px] text-[#006621]">cardealer.vn</div>
                  <div className="text-[13px] text-[#545454]">
                    {seoDescription || 'Mô tả SEO sẽ hiện ở đây.'}
                  </div>
                </div>
              </section>
              <section className="grid gap-2 rounded-[14px] border bg-card p-5 shadow-sm">
                <SectionTitle>Quyền hiển thị</SectionTitle>
                <p className="text-[13px] text-muted-foreground">
                  Mỗi khóa có cờ công khai/không công khai cố định. BFF chỉ trả
                  khóa công khai cho website.
                </p>
              </section>
            </aside>
          </div>

          <div
            role="alert"
            aria-live="polite"
            className="min-h-0 text-sm text-destructive"
          >
            {formError}
          </div>
          <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-between gap-2.5 border-t bg-white/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-amber-700">
              {invalid > 0 ? (
                <>
                  <AlertTriangle className="size-4" aria-hidden /> Có {invalid}{' '}
                  trường chưa hợp lệ
                </>
              ) : dirty ? (
                <>
                  <AlertTriangle className="size-4" aria-hidden /> Có thay đổi
                  chưa lưu — rời trang sẽ được cảnh báo
                </>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty}
                onClick={() => form.reset(toFormValues(query.data.values))}
              >
                Hoàn tác
              </Button>
              <SubmitButton pending={save.isPending}>Lưu cấu hình</SubmitButton>
            </div>
          </div>
          {guard}
        </form>
      </Form>
    </>
  );
}
