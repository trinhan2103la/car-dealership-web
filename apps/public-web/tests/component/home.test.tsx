import { render, screen } from '@testing-library/react';
import { CarCard } from '@/components/catalog/car-card';
import { QuickSearch } from '@/components/home/quick-search';
import type { PublicBrand, PublicCar } from '@/lib/public-catalog';

const car: PublicCar = {
  id: '3a24dae8-72be-4e9d-4c25-889a08a320c7',
  brandName: 'Toyota',
  brandSlug: 'toyota',
  name: 'Vios',
  slug: 'vios',
  minPrice: 458_000_000,
  maxPrice: 600_000_000,
  coverStorageKey: 'abc123',
  coverAlt: 'Toyota Vios màu trắng',
  isFeatured: true,
  bodyTypes: ['Sedan'],
  fuels: ['Xăng'],
  transmissions: ['Số tự động'],
  seats: [5],
};

describe('CarCard', () => {
  it('link tới trang chi tiết, hiện giá tham khảo và thông số chính', () => {
    render(<CarCard car={car} imageBase="https://cdn.example.com/b" />);
    expect(screen.getByRole('link', { name: 'Vios' })).toHaveAttribute('href', '/xe/toyota/vios');
    expect(screen.getByText('Từ 458 triệu')).toBeInTheDocument();
    expect(screen.getByText('Sedan')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Toyota Vios màu trắng' })).toHaveAttribute(
      'src',
      'https://cdn.example.com/b/3a24dae872be4e9d4c25889a08a320c7/abc123-md.webp',
    );
  });

  it('chưa cấu hình ảnh thì hiện khung giữ chỗ và vẫn có tên xe; chưa có giá thì Liên hệ', () => {
    render(<CarCard car={{ ...car, coverAlt: undefined, minPrice: undefined, maxPrice: undefined }} imageBase={null} />);
    expect(screen.getByRole('img', { name: 'Toyota Vios' })).toBeInTheDocument();
    expect(screen.getByText('Liên hệ')).toBeInTheDocument();
  });
});

describe('QuickSearch', () => {
  const brands: PublicBrand[] = [{ id: '1', name: 'Honda', slug: 'honda', displayOrder: 1 }];

  it('là form GET tới /xe với ô thương hiệu theo slug và hai ô giá', () => {
    render(<QuickSearch brands={brands} />);
    const form = screen.getByRole('search', { name: 'Tìm nhanh xe' });
    expect(form).toHaveAttribute('action', '/xe');
    expect(form).toHaveAttribute('method', 'get');
    expect(screen.getByLabelText('Thương hiệu')).toHaveAttribute('name', 'brand');
    expect(screen.getByRole('option', { name: 'Honda' })).toHaveValue('honda');
    expect(screen.getByLabelText('Giá từ')).toHaveAttribute('name', 'min');
    expect(screen.getByLabelText('Giá đến')).toHaveAttribute('name', 'max');
  });

  it('chưa có thương hiệu thì ẩn ô thương hiệu, vẫn tìm được theo giá', () => {
    render(<QuickSearch brands={[]} />);
    expect(screen.queryByLabelText('Thương hiệu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tìm xe' })).toBeInTheDocument();
  });
});