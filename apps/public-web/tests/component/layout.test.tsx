import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { SiteFooterView } from '@/components/layout/site-footer';
import { SiteHeaderView } from '@/components/layout/site-header';
import { EMPTY_SETTINGS, type PublicSettings } from '@/lib/public-settings';

const pathname = vi.hoisted(() => ({ value: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

const FULL: PublicSettings = {
  ...EMPTY_SETTINGS,
  logo: 'https://cdn.example.com/logo.png',
  hotline: '+84900000100',
  companyAddress: '1 Đường Demo, Quận 1, TP.HCM',
  homeDescription: 'Mô tả đại lý demo.',
  socialLinks: [{ network: 'facebook', url: 'https://facebook.com/demo' }],
};

describe('SiteHeaderView', () => {
  it('không có logo thì hiện tên đại lý dạng chữ (Req 1.9)', () => {
    render(<SiteHeaderView settings={EMPTY_SETTINGS} />);
    const home = screen.getByRole('link', { name: 'Car Dealership - Trang chủ' });
    expect(home).toHaveTextContent('Car Dealership');
    expect(within(home).queryByRole('img')).toBeNull();
    // Không có hotline thì không có nút gọi.
    expect(screen.queryByRole('link', { name: /Gọi hotline/ })).toBeNull();
  });

  it('có logo thì dùng ảnh, có hotline thì có link tel:', () => {
    render(<SiteHeaderView settings={FULL} />);
    const home = screen.getByRole('link', { name: 'Car Dealership - Trang chủ' });
    expect(home.querySelector('img')).toHaveAttribute('src', 'https://cdn.example.com/logo.png');
    expect(screen.getByRole('link', { name: 'Gọi hotline 0900 000 100' })).toHaveAttribute(
      'href',
      'tel:+84900000100',
    );
  });

  it('đánh dấu mục đang chọn bằng aria-current, kể cả ở trang con', () => {
    pathname.value = '/xe/toyota/vios';
    render(<SiteHeaderView settings={EMPTY_SETTINGS} />);
    const nav = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    expect(within(nav).getByRole('link', { name: 'Mẫu xe' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Trang chủ' })).not.toHaveAttribute('aria-current');
    pathname.value = '/';
  });

  it('có nút mở menu mobile', () => {
    render(<SiteHeaderView settings={EMPTY_SETTINGS} />);
    expect(screen.getByRole('button', { name: 'Mở menu' })).toBeInTheDocument();
  });
});

describe('SiteFooterView', () => {
  it('hiện hotline, địa chỉ, năm và link mạng xã hội mở tab mới an toàn', () => {
    render(<SiteFooterView settings={FULL} year={2026} />);
    expect(screen.getByRole('link', { name: /Hotline: 0900 000 100/ })).toHaveAttribute('href', 'tel:+84900000100');
    expect(screen.getByText('1 Đường Demo, Quận 1, TP.HCM')).toBeInTheDocument();
    expect(screen.getByText(/© 2026 Car Dealership/)).toBeInTheDocument();
    const social = screen.getByRole('link', { name: /Facebook/ });
    expect(social).toHaveAttribute('target', '_blank');
    expect(social).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('không có setting thì vẫn render, không có mục rỗng', () => {
    render(<SiteFooterView settings={EMPTY_SETTINGS} year={2026} />);
    expect(screen.queryByRole('link', { name: /Hotline/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Chính sách quyền riêng tư' })).toHaveAttribute('href', '/chinh-sach-quyen-rieng-tu');
    expect(screen.getByRole('link', { name: 'Tìm showroom gần bạn' })).toHaveAttribute('href', '/showroom');
  });
});
