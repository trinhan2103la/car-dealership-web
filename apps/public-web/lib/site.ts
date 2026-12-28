/**
 * Cấu hình tĩnh của Public_Website: tên hiển thị và điều hướng chính.
 * Nội dung chỉnh được (logo, hotline, địa chỉ, mạng xã hội...) KHÔNG nằm ở đây mà đến từ Website_Setting qua BFF.
 */
export const SITE_NAME = 'Car Dealership';

export interface NavItem {
  href: string;
  label: string;
}

/** Thứ tự = thứ tự hiển thị trên header (desktop, menu mobile) và cột "Khám phá" ở footer. */
export const MAIN_NAV: readonly NavItem[] = [
  { href: '/', label: 'Trang chủ' },
  { href: '/xe', label: 'Mẫu xe' },
  { href: '/showroom', label: 'Showroom' },
  { href: '/lien-he', label: 'Liên hệ' },
];

export const LEGAL_NAV: readonly NavItem[] = [{ href: '/chinh-sach-quyen-rieng-tu', label: 'Chính sách quyền riêng tư' }];

/** Mục đang chọn: trang chủ chỉ khớp đúng "/", các mục khác khớp cả trang con (`/xe/toyota/vios` thuộc "Mẫu xe"). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') {
    return pathname === '/';
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
