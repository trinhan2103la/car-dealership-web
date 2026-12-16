import { fireEvent, render, screen, within } from '@testing-library/react';
import { Gallery } from '@/components/cars/gallery';
import { SpecGroups } from '@/components/cars/spec-groups';
import { VariantList } from '@/components/cars/variant-list';
import type { PublicImage, PublicVariant } from '@/lib/public-catalog';

const BASE = 'https://cdn.example.com/b';
const CAR_ID = '3a24dae8-72be-4e9d-4c25-889a08a320c7';

const images: PublicImage[] = [
  { storageKey: 'aaa', alt: 'Đầu xe', isCover: true },
  { storageKey: 'bbb', alt: undefined, isCover: false },
];

describe('Gallery', () => {
  it('ảnh đầu (cover) hiển thị trước; mọi ảnh có alt chứa Brand + model; bấm thumbnail đổi ảnh', () => {
    render(<Gallery carId={CAR_ID} brandName="Toyota" modelName="Vios" images={images} imageBase={BASE} />);
    const main = screen.getAllByRole('img')[0];
    expect(main).toHaveAttribute('src', expect.stringContaining('/aaa-md.webp'));
    expect(main).toHaveAttribute('alt', 'Toyota Vios — Đầu xe');
    expect(main).toHaveAttribute('loading', 'eager');
    fireEvent.click(screen.getByRole('button', { name: /Xem ảnh 2: Toyota Vios/ }));
    expect(screen.getAllByRole('img')[0]).toHaveAttribute('alt', 'Toyota Vios');
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
  });

  it('không có ảnh thì hiện khung giữ chỗ có tên xe', () => {
    render(<Gallery carId={CAR_ID} brandName="Toyota" modelName="Vios" images={[]} imageBase={BASE} />);
    expect(screen.getByRole('img', { name: 'Toyota Vios' })).toBeInTheDocument();
  });
});

const variants: PublicVariant[] = [
  {
    id: 'v1',
    name: '1.5G CVT',
    referencePrice: 545_000_000,
    contactForPrice: false,
    seats: 5,
    transmission: 'CVT',
    extraSpecGroups: [{ group: 'An toàn', items: [{ name: 'Túi khí', value: '7' }] }, { group: 'Nhóm rỗng', items: [] }],
  },
  { id: 'v2', name: 'Sport', referencePrice: 700_000_000, contactForPrice: true, extraSpecGroups: [] },
];

describe('VariantList', () => {
  it('giá đúng định dạng; phiên bản giá liên hệ chỉ hiện "Liên hệ", không có số tiền', () => {
    render(<VariantList variants={variants} />);
    const rows = screen.getAllByRole('listitem');
    expect(within(rows[0]).getByText('545.000.000 ₫')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Giá tham khảo')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Liên hệ')).toBeInTheDocument();
    expect(rows[1].textContent).not.toMatch(/\d{3}\.\d{3}/);
  });

  it('chưa có phiên bản nào thì có thông báo', () => {
    render(<VariantList variants={[]} />);
    expect(screen.getByText(/Chưa có phiên bản/)).toBeInTheDocument();
  });
});

describe('SpecGroups', () => {
  it('nhóm Extra_Spec rỗng không render; chọn phiên bản khác đổi thông số', () => {
    render(<SpecGroups variants={variants} />);
    expect(screen.getByText('An toàn')).toBeInTheDocument();
    expect(screen.queryByText('Nhóm rỗng')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Phiên bản'), { target: { value: 'v2' } });
    expect(screen.queryByText('An toàn')).not.toBeInTheDocument();
  });
});