import { render, screen } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { ProvinceFilter } from '@/components/showroom/province-filter';
import { ShowroomBrowserView, selectedProvince } from '@/components/showroom/showroom-browser';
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

describe('ShowroomBrowserView: lọc tỉnh ở trình duyệt', () => {
  const items = [
    { id: '1', province: 'Hà Nội', card: <p>Showroom Hà Nội</p> },
    { id: '2', province: 'TP.HCM', card: <p>Showroom Quận 1</p> },
  ];

  it('chọn tỉnh chỉ hiện showroom của tỉnh đó; bấm chip đổi URL bằng pushState', () => {
    const push = vi.spyOn(window.history, 'pushState');
    render(<ShowroomBrowserView provinces={['Hà Nội', 'TP.HCM']} items={items} selected="Hà Nội" />);
    expect(screen.getByText('Showroom Hà Nội')).toBeInTheDocument();
    expect(screen.queryByText('Showroom Quận 1')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'TP.HCM' }));
    expect(push).toHaveBeenCalledWith(null, '', '/showroom?province=TP.HCM');
    push.mockRestore();
  });

  it('tỉnh không có showroom: trạng thái rỗng với link "Xem tất cả"', () => {
    render(<ShowroomBrowserView provinces={['Hà Nội']} items={items} selected="Đà Nẵng" />);
    expect(screen.getByText('Chưa có showroom ở khu vực này')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem tất cả' })).toHaveAttribute('href', '/showroom');
  });

  it('đọc ?province= có khoảng trắng; rỗng thì là tất cả', () => {
    expect(selectedProvince(new URLSearchParams('province=%20H%C3%A0%20N%E1%BB%99i%20'))).toBe('Hà Nội');
    expect(selectedProvince(new URLSearchParams('province='))).toBeUndefined();
  });
});

describe('ShowroomCard không truyền now', () => {
  it('ở trình duyệt vẫn tính trạng thái mở cửa theo giờ hiện tại', () => {
    const always = { ...full, openingHours: (['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const).map((day) => ({ day, closed: false, open: '00:00', close: '23:59' })) };
    render(<ShowroomCard showroom={always} />);
    expect(screen.getByText(/Đang mở cửa|Đã đóng cửa/)).toBeInTheDocument();
  });
});