import { Button } from '@car-dealership/ui/components/button';
import { cn } from '@car-dealership/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, CheckCircle2, Eye, XCircle } from 'lucide-react';
import { useState } from 'react';
import { CarIllustration } from '@/components/CarIllustration';
import { PageHeader } from '@/components/PageHeader';
import { SectionTitle } from '@/components/ui/section-title';
import { api } from '@/lib/api/client';
import { usePagedList } from '@/lib/api/hooks';
import { errorMessage } from '@/lib/api/problem';
import { imageUrl } from '@/lib/image-url';
import { ImageGallery } from '../images/ImageGallery';
import { ImageUploader } from '../images/ImageUploader';
import { PublishPanel } from '../publish/PublishPanel';
import { ruleLabel } from '../publish/publishRules';
import { StatusBadge } from '../StatusBadge';
import type { Brand, CarModel, PublishCheck } from '../types';
import { VariantsPanel } from '../variants/VariantsPanel';
import { ModelForm } from './ModelForm';
import { FormSkeleton } from '@/components/feedback/loading';

export function carModelQuery(id: string) {
  return {
    queryKey: ['car-models', id] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      api.get<CarModel>(`/api/admin/car-models/${id}`, signal),
  };
}

type TabId = 'info' | 'variants' | 'images' | 'publish';

export function ModelEditorPage({ id }: { id: string }) {
  const navigate = useNavigate();
  const isNew = id === 'new';
  const [tab, setTab] = useState<TabId>('info');
  const brands = usePagedList<Brand>('brands', '/api/admin/brands', {
    page: 1,
    pageSize: 100,
    q: '',
    filters: {},
  });
  const model = useQuery({ ...carModelQuery(id), enabled: !isNew });
  const check = useQuery({
    queryKey: ['car-models', id, 'publish-check'],
    queryFn: ({ signal }) =>
      api.get<PublishCheck>(
        `/api/admin/car-models/${id}/publish-check`,
        signal,
      ),
    enabled: !isNew,
  });
  const brandList = brands.data?.items ?? [];
  const brand = brandList.find((b) => b.id === model.data?.brandId);
  const data = model.data;

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'info', label: 'Thông tin chung' },
    {
      id: 'variants',
      label: 'Phiên bản & thông số',
      count: data?.variants.length,
    },
    { id: 'images', label: 'Hình ảnh', count: data?.images.length },
    { id: 'publish', label: 'Xuất bản' },
  ];

  const title = isNew
    ? 'Thêm mẫu xe'
    : data
      ? `${brand?.name ?? ''} ${data.name}`.trim()
      : 'Mẫu xe';
  const cover = data?.images.find((i) => i.isCover);
  const coverUrl =
    data && cover ? imageUrl(data.id, cover.storageKey, 'md') : undefined;
  const rules = check.data?.rules ?? [];
  const passed = rules.filter((r) => r.passed).length;

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <Button
              asChild
              variant="outline"
              size="icon"
              aria-label="Quay lại danh sách"
            >
              <Link to="/models">
                <ArrowLeft className="size-4" aria-hidden />
              </Link>
            </Button>
            {title}
            {data && <StatusBadge status={data.status} />}
          </span>
        }
        description={
          data ? (
            <span className="font-mono">
              /xe/{brand?.slug ?? '…'}/{data.slug}
            </span>
          ) : undefined
        }
        actions={
          !isNew && (
            <Button variant="outline" onClick={() => setTab('publish')}>
              <Eye className="size-4" aria-hidden /> Xem trước
            </Button>
          )
        }
      />

      {model.error ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(model.error)}
        </p>
      ) : !isNew && !data ? (
        <FormSkeleton fields={6} />
      ) : (
        <div
          className={cn(
            'grid min-w-0 gap-4',
            !isNew && 'xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start',
          )}
        >
          <div className="grid min-w-0 gap-4">
            {!isNew && (
              <div
                role="tablist"
                aria-label="Các phần của mẫu xe"
                className="flex gap-1 overflow-x-auto border-b"
              >
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    id={`tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls={`panel-${t.id}`}
                    onClick={() => setTab(t.id)}
                    className="-mb-px whitespace-nowrap border-b-2 border-transparent px-3.5 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground aria-selected:border-primary aria-selected:text-primary"
                  >
                    {t.label}
                    {t.count !== undefined && (
                      <span className="ml-1.5 rounded-full bg-slate-200 px-2 py-px text-xs text-slate-700">
                        {t.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            <div
              role={isNew ? undefined : 'tabpanel'}
              id={`panel-${tab}`}
              aria-labelledby={`tab-${tab}`}
              className="grid min-w-0 gap-4"
            >
              {(isNew || tab === 'info') && (
                <ModelForm
                  model={data}
                  brands={brandList}
                  onCreated={(newId) =>
                    void navigate({
                      to: '/models/$id',
                      params: { id: newId },
                      replace: true,
                    })
                  }
                />
              )}
              {!isNew && data && tab === 'variants' && (
                <VariantsPanel carModelId={id} variants={data.variants} />
              )}
              {!isNew && data && tab === 'images' && (
                <div className="grid gap-4 rounded-[14px] border bg-card p-5 shadow-sm">
                  <ImageUploader
                    carModelId={id}
                    currentCount={data.images.length}
                  />
                  <ImageGallery carModelId={id} images={data.images} />
                </div>
              )}
              {!isNew && data && tab === 'publish' && (
                <PublishPanel model={data} brandSlug={brand?.slug} />
              )}
            </div>
          </div>

          {!isNew && data && (
            <aside
              aria-label="Tóm tắt"
              className="grid gap-4 xl:sticky xl:top-[76px]"
            >
              <section className="grid gap-3 rounded-[14px] border bg-card p-5 shadow-sm">
                <SectionTitle>Sẵn sàng xuất bản</SectionTitle>
                <div
                  className="h-2 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={rules.length || 1}
                  aria-valuenow={passed}
                >
                  <i
                    className="block h-full rounded-full bg-primary"
                    style={{
                      width: `${rules.length ? (passed / rules.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <b className="tabular-nums">
                  {passed} / {rules.length} quy tắc đạt
                </b>
                <ul className="m-0 grid list-none gap-2 p-0 text-[13.5px]">
                  {rules.map((r) => (
                    <li key={r.code} className="flex items-start gap-2.5">
                      {r.passed ? (
                        <CheckCircle2
                          className="mt-0.5 size-5 flex-none text-green-700"
                          aria-label="Đạt"
                        />
                      ) : (
                        <XCircle
                          className="mt-0.5 size-5 flex-none text-red-700"
                          aria-label="Chưa đạt"
                        />
                      )}
                      <span>{ruleLabel(r)}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="grid gap-2 rounded-[14px] border bg-card p-5 shadow-sm">
                <SectionTitle>Ảnh cover</SectionTitle>
                <div className="aspect-[16/10] overflow-hidden rounded-[10px] bg-muted">
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt={cover?.alt ?? ''}
                      className="size-full object-cover"
                    />
                  ) : (
                    <CarIllustration className="size-full" />
                  )}
                </div>
              </section>
            </aside>
          )}
        </div>
      )}
    </>
  );
}
