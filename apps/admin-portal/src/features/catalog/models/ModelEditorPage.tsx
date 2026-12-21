import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { api } from '@/lib/api/client';
import { usePagedList } from '@/lib/api/hooks';
import { errorMessage } from '@/lib/api/problem';
import { ImageGallery } from '../images/ImageGallery';
import { ImageUploader } from '../images/ImageUploader';
import { PublishPanel } from '../publish/PublishPanel';
import { StatusBadge } from '../StatusBadge';
import type { Brand, CarModel } from '../types';
import { VariantsPanel } from '../variants/VariantsPanel';
import { ModelForm } from './ModelForm';

export function carModelQuery(id: string) {
  return {
    queryKey: ['car-models', id] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) => api.get<CarModel>(`/api/admin/car-models/${id}`, signal),
  };
}

const TABS = [
  { id: 'info', label: 'Thông tin' },
  { id: 'variants', label: 'Phiên bản' },
  { id: 'images', label: 'Ảnh' },
  { id: 'publish', label: 'Xuất bản' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export function ModelEditorPage({ id }: { id: string }) {
  const navigate = useNavigate();
  const isNew = id === 'new';
  const [tab, setTab] = useState<TabId>('info');
  const brands = usePagedList<Brand>('brands', '/api/admin/brands', { page: 1, pageSize: 100, q: '', filters: {} });
  const model = useQuery({ ...carModelQuery(id), enabled: !isNew });
  const brandList = brands.data?.items ?? [];
  const brandSlug = brandList.find((b) => b.id === model.data?.brandId)?.slug;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link to="/models" className="text-sm text-muted-foreground underline-offset-2 hover:underline">
          ← Danh sách mẫu xe
        </Link>
        <div className="mt-1 flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{isNew ? 'Thêm mẫu xe' : (model.data?.name ?? 'Mẫu xe')}</h1>
          {model.data && <StatusBadge status={model.data.status} />}
        </div>
      </div>

      {!isNew && (
        <div role="tablist" aria-label="Các phần của mẫu xe" className="flex gap-1 border-b">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground aria-selected:border-primary aria-selected:text-foreground"
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {model.error ? (
        <p role="alert" className="text-sm text-destructive">{errorMessage(model.error)}</p>
      ) : !isNew && !model.data ? (
        <p className="text-muted-foreground">Đang tải…</p>
      ) : (
        <div role={isNew ? undefined : 'tabpanel'} id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {(isNew || tab === 'info') && (
            <ModelForm
              model={model.data}
              brands={brandList}
              onCreated={(newId) => void navigate({ to: '/models/$id', params: { id: newId }, replace: true })}
            />
          )}
          {!isNew && model.data && tab === 'variants' && <VariantsPanel carModelId={id} variants={model.data.variants} />}
          {!isNew && model.data && tab === 'images' && (
            <div className="flex flex-col gap-4">
              <ImageUploader carModelId={id} currentCount={model.data.images.length} />
              <ImageGallery carModelId={id} images={model.data.images} />
            </div>
          )}
          {!isNew && model.data && tab === 'publish' && <PublishPanel model={model.data} brandSlug={brandSlug} />}
        </div>
      )}
    </div>
  );
}