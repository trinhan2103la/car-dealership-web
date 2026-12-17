import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';
import { CarListBrowser } from '@/components/cars/car-list-browser';
import { parseFilters, toBffQuery } from '@/lib/filters-url';
import type { PublicCarList } from '@/lib/public-catalog';
import { carListKey } from '@/lib/queries/car-list';

let search = new URLSearchParams();
vi.mock('next/navigation', () => ({ useSearchParams: () => search }));

const LIST: PublicCarList = {
  items: [
    {
      id: '3a24dae8-72be-4e9d-4c25-889a08a320c7',
      brandName: 'Toyota',
      brandSlug: 'toyota',
      name: 'Vios',
      slug: 'vios',
      minPrice: 458_000_000,
      isFeatured: false,
      bodyTypes: ['Sedan'],
      fuels: ['Xăng'],
      transmissions: ['Số tự động'],
      seats: [5],
    },
  ],
  totalItems: 13,
  totalPages: 2,
  page: 1,
  pageSize: 12,
};

function renderWith(query: string, seed?: PublicCarList) {
  search = new URLSearchParams(query);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
  if (seed) {
    client.setQueryData(carListKey(toBffQuery(parseFilters(search))), seed);
  }
  render(
    <QueryClientProvider client={client}>
      <CarListBrowser brands={[{ slug: 'toyota', name: 'Toyota' }]} imageBase={null} />
    </QueryClientProvider>,
  );
  return client;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CarListBrowser', () => {
  it('dùng dữ liệu server đã hydrate: hiện ngay, không gọi lại BFF', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWith('brand=toyota', LIST);
    expect(screen.getByRole('link', { name: /Vios/ })).toHaveAttribute('href', '/xe/toyota/vios');
    expect(screen.getByText('13')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trang 2' })).toHaveAttribute('href', '/xe?brand=toyota&page=2');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('chưa có dữ liệu: hiện "Đang tải" rồi gọi /api/public/cars ở client', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(LIST), { status: 200, headers: { 'content-type': 'application/json' } })),
    );
    renderWith('');
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải danh sách xe');
    expect(await screen.findByRole('link', { name: /Vios/ })).toBeInTheDocument();
  });

  it('BFF trả 400: hiện "Đặt lại bộ lọc" (không có nút Thử lại)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 400 })));
    renderWith('page=abc');
    expect(await screen.findByRole('link', { name: 'Đặt lại bộ lọc' })).toHaveAttribute('href', '/xe');
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });

  it('tick thương hiệu: chỉ đổi URL (replaceState), không điều hướng', () => {
    const replace = vi.spyOn(window.history, 'replaceState');
    renderWith('', LIST);
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Toyota' })[0]);
    expect(replace).toHaveBeenCalledWith(null, '', '/xe?brand=toyota');
    replace.mockRestore();
  });
});