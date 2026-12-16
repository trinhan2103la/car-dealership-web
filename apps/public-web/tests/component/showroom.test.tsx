import { render, screen } from '@testing-library/react';
import { ProvinceFilter } from '@/components/showroom/province-filter';
import { ShowroomCard } from '@/components/showroom/showroom-card';
import type { PublicShowroom } from '@/lib/public-showrooms';

const MON_10H = new Date('2026-01-05T03:00:00Z');

const full: PublicShowroom = {
  id: '1',
  name: 'Showroom Quận 1',
  address: '1 Lê Lợi, Quận 1',
  province: 'TP.HCM',
  phone: '+84900000100',
  email: 'q1@example.com',
  latitude: 10.77,
  longitude: 106.7,
  openingHours: [{ day: 'monday', closed: false, open: '08:00', close: '18:00' }],
};

describe('ShowroomCard', () => {
  it('hiển thị liên hệ, trạng thái mở cửa và link chỉ đường mở tab mới', () => {
    render(<ShowroomCard showroom={full} now={MON_10H} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Showroom Quận 1' })).toBeInTheDocument();
    expect(screen.getByText('Đang mở cửa')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '0900 000 100' })).toHaveAttribute('href', 'tel:+84900000100');
    const directions = screen.getByRole('link', { name: /Chỉ đường/ });
    expect(directions).toHaveAttribute('target', '_blank');
    expect(directions).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('không có tọa độ thì không có nút Chỉ đường; không khai báo giờ thì không có trạng thái', () => {
    render(<ShowroomCard showroom={{ ...full, latitude: undefined, openingHours: [] }} now={MON_10H} />);
    expect(screen.queryByRole('link', { name: /Chỉ đường/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Đang mở cửa')).not.toBeInTheDocument();
    expect(screen.queryByText('Đã đóng cửa')).not.toBeInTheDocument();
  });
});

describe('ProvinceFilter', () => {
  it('đánh dấu tỉnh đang chọn và link mang ?province=', () => {
    render(<ProvinceFilter provinces={['Hà Nội', 'TP.HCM']} selected="Hà Nội" />);
    expect(screen.getByRole('link', { name: 'Hà Nội' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: 'Hà Nội' })).toHaveAttribute('href', expect.stringContaining('province='));
    expect(screen.getByRole('link', { name: 'Tất cả' })).not.toHaveAttribute('aria-current');
  });

  it('không chọn tỉnh thì "Tất cả" được đánh dấu', () => {
    render(<ProvinceFilter provinces={['Hà Nội']} selected={undefined} />);
    expect(screen.getByRole('link', { name: 'Tất cả' })).toHaveAttribute('aria-current', 'true');
  });
});
