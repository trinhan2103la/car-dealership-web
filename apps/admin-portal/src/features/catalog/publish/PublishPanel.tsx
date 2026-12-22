import { Button } from '@car-dealership/ui/components/button';
import { useQuery, useQueryClient, useSuspenseQuery, useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { notifyError, notifySuccess } from '@/components/feedback/toast';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { meQueryOptions } from '@/lib/auth';
import { StatusBadge } from '../StatusBadge';
import type { CarModel, CatalogStatus, PublishCheck, PublishRule } from '../types';
import { PublishChecklist } from './PublishChecklist';
import { TransitionButtons } from './TransitionButtons';
import { violatedRules } from './publishRules';

const PUBLIC_SITE = import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined;

/**
 * Xuất bản / ẩn / lưu trữ CarModel và từng phiên bản. 422 → checklist liệt kê MỌI quy tắc vi phạm. "Xem trước" mở
 * trang chi tiết Public_Website khi đã Published, ngược lại hiện bản xem trước nội bộ ngay trong màn hình.
 */
export function PublishPanel({ model, brandSlug }: { model: CarModel; brandSlug?: string }) {
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const canPublish = me.user.permissions.includes('Catalog.Publish');
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState<{ scope: string; rules: PublishRule[] } | null>(null);
  const [preview, setPreview] = useState(false);

  const check = useQuery({
    queryKey: ['car-models', model.id, 'publish-check'],
    queryFn: ({ signal }) => api.get<PublishCheck>(`/api/admin/car-models/${model.id}/publish-check`, signal),
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['car-models', model.id] });

  const transition = useMutation({
    mutationFn: ({ path, to, stamp }: { path: string; to: CatalogStatus; stamp: string; scope: string }) =>
      api.post(path, { to, concurrencyStamp: stamp }),
    onSuccess: (_d, v) => {
      setFailed(null);
      notifySuccess(v.to === 'Published' ? 'Đã xuất bản.' : v.to === 'Hidden' ? 'Đã ẩn.' : 'Đã lưu trữ.');
      refresh();
    },
    onError: (error, v) => {
      if (error instanceof ApiError && error.status === 422) {
        setFailed({ scope: v.scope, rules: violatedRules(error) });
      } else {
        notifyError(error);
      }
      refresh();
    },
  });

  const publicUrl = PUBLIC_SITE && brandSlug ? `${PUBLIC_SITE.replace(/\/+$/, '')}/xe/${brandSlug}/${model.slug}` : undefined;

  return (
    <section aria-labelledby="publish-heading" className="flex flex-col gap-4 rounded-[14px] border bg-card p-5 shadow-sm">
      <h2 id="publish-heading" className="text-[15px] font-bold">Vòng đời &amp; xuất bản</h2>

      <div className="flex flex-wrap items-center gap-2 rounded-md border p-3">
        <span className="font-medium">{model.name}</span>
        <StatusBadge status={model.status} />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <TransitionButtons
            status={model.status}
            entityName={model.name}
            canPublish={canPublish}
            pending={transition.isPending}
            onTransition={(to) =>
              transition.mutate({ path: `/api/admin/car-models/${model.id}/transitions`, to, stamp: model.concurrencyStamp, scope: 'model' })
            }
          />
          {model.status === 'Published' && publicUrl ? (
            <Button asChild size="sm" variant="outline">
              <a href={publicUrl} target="_blank" rel="noreferrer">Xem trên website</a>
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setPreview((p) => !p)} aria-expanded={preview}>
              Xem trước
            </Button>
          )}
        </div>
      </div>

      {failed?.scope === 'model' && (
        <div role="alert" className="rounded-[10px] border border-amber-200 bg-amber-50 p-3">
          <p className="mb-2 text-sm font-medium text-amber-800">Chưa thể xuất bản, còn {failed.rules.length} điều kiện chưa đạt:</p>
          <PublishChecklist rules={failed.rules} />
        </div>
      )}

      {check.data && model.status !== 'Published' && (
        <PublishChecklist title="Kiểm tra trước khi xuất bản" rules={check.data.rules.map((r) => ({ ...r }))} />
      )}

      {preview && <InternalPreview model={model} />}

      <div>
        <h3 className="mb-2 text-sm font-medium">Phiên bản</h3>
        <ul className="flex flex-col gap-2">
          {model.variants.length === 0 && <li className="text-sm text-muted-foreground">Chưa có phiên bản.</li>}
          {model.variants.map((v) => (
            <li key={v.id} className="rounded-md border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{v.name}</span>
                <StatusBadge status={v.status} />
                <div className="ml-auto flex gap-2">
                  <TransitionButtons
                    status={v.status}
                    entityName={`${model.name} ${v.name}`}
                    canPublish={canPublish}
                    pending={transition.isPending}
                    onTransition={(to) =>
                      transition.mutate({ path: `/api/admin/car-models/${model.id}/variants/${v.id}/transitions`, to, stamp: v.concurrencyStamp, scope: v.id })
                    }
                  />
                </div>
              </div>
              {failed?.scope === v.id && (
                <div role="alert" className="mt-2">
                  <PublishChecklist rules={failed.rules} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function InternalPreview({ model }: { model: CarModel }) {
  const cover = model.images.find((i) => i.isCover);
  return (
    <article aria-label="Bản xem trước" className="rounded-md border border-dashed p-4">
      <p className="mb-2 text-xs uppercase text-muted-foreground">Bản xem trước nội bộ (chưa hiển thị công khai)</p>
      <h3 className="text-xl font-semibold">{model.name}</h3>
      {cover && <p className="text-sm text-muted-foreground">Ảnh bìa: {cover.alt}</p>}
      <p className="mt-2 whitespace-pre-line text-sm">{model.description || 'Chưa có mô tả.'}</p>
      <ul className="mt-2 list-inside list-disc text-sm">
        {model.variants.map((v) => (
          <li key={v.id}>{v.name}: {v.contactForPrice ? 'Giá liên hệ' : v.referencePrice != null ? `${new Intl.NumberFormat('vi-VN').format(v.referencePrice)} đ` : 'Chưa có giá'}</li>
        ))}
      </ul>
    </article>
  );
}