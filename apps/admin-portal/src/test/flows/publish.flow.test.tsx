import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { AppToaster } from '@/components/feedback/toast';
import { StatusBadge } from '@/features/catalog/StatusBadge';
import { carModelQuery } from '@/features/catalog/models/ModelEditorPage';
import { PublishPanel } from '@/features/catalog/publish/PublishPanel';
import type { CarModel } from '@/features/catalog/types';
import { meQueryOptions } from '@/lib/auth';
import { adminUser, installMsw } from '../msw/setup';
import { server } from '../msw/server';

installMsw();

let current: CarModel = {
  id: 'm1', brandId: 'b1', name: 'Vios', slug: 'vios', status: 'Draft', isFeatured: false, displayOrder: 0,
  concurrencyStamp: 'st1', description: '', variants: [], images: [],
};

function Harness() {
  const q = useQuery(carModelQuery('m1'));
  if (!q.data) return <p>Đang tải…</p>;
  return (
    <>
      <div data-testid="model-status"><StatusBadge status={q.data.status} /></div>
      <PublishPanel model={q.data} brandSlug="toyota" />
    </>
  );
}

function renderHarness() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(meQueryOptions.queryKey, { user: adminUser(['Catalog.Edit', 'Catalog.Publish']) });
  render(
    <QueryClientProvider client={qc}>
      <Harness />
      <AppToaster />
    </QueryClientProvider>,
  );
}

const failing = [
  { code: 'SingleCoverImage', passed: false, message: 'Cần đúng một ảnh cover' },
  { code: 'DescriptionLength', passed: false, message: 'Mô tả cần từ 50 đến 5000 ký tự' },
  { code: 'BrandActive', passed: true, message: 'Brand phải đang Active' },
];

describe('luồng xuất bản CarModel', () => {
  it('thất bại → checklist liệt kê đủ mọi quy tắc vi phạm, trạng thái vẫn là Nháp', async () => {
    current = { ...current, status: 'Draft' };
    server.use(
      http.get('/api/admin/car-models/m1', () => HttpResponse.json(current)),
      http.get('/api/admin/car-models/m1/publish-check', () => HttpResponse.json({ canPublish: false, rules: failing, invalidImageIds: [] })),
      http.post('/api/admin/car-models/m1/transitions', () =>
        HttpResponse.json(
          { title: 'Không thể xuất bản', status: 422, code: 'BusinessRule', rules: failing },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    renderHarness();

    await userEvent.click((await screen.findAllByRole('button', { name: 'Xuất bản' }))[0]!);
    const alert = (await screen.findAllByRole('alert'))[0]!;
    expect(alert).toHaveTextContent('còn 2 điều kiện chưa đạt');
    expect(within(alert).getByText('Cần đúng một ảnh bìa')).toBeInTheDocument();
    expect(within(alert).getByText('Mô tả cần từ 50 đến 5000 ký tự')).toBeInTheDocument();
    expect(within(screen.getByTestId('model-status')).getByText('Nháp')).toBeInTheDocument();
  });

  it('thành công → badge chuyển Đã xuất bản và có toast', async () => {
    current = { ...current, status: 'Draft' };
    server.use(
      http.get('/api/admin/car-models/m1', () => HttpResponse.json(current)),
      http.get('/api/admin/car-models/m1/publish-check', () => HttpResponse.json({ canPublish: true, rules: [], invalidImageIds: [] })),
      http.post('/api/admin/car-models/m1/transitions', async ({ request }) => {
        const body = (await request.json()) as { to: string; concurrencyStamp: string };
        expect(body).toEqual({ to: 'Published', concurrencyStamp: 'st1' });
        current = { ...current, status: 'Published', concurrencyStamp: 'st2' };
        return HttpResponse.json(current);
      }),
    );
    renderHarness();

    await userEvent.click((await screen.findAllByRole('button', { name: 'Xuất bản' }))[0]!);
    expect(await within(screen.getByTestId('model-status')).findByText('Đã xuất bản')).toBeInTheDocument();
    expect(await screen.findByText('Đã xuất bản.')).toBeInTheDocument();
  });
});