import {
  CalendarClock, Car, Inbox, LayoutDashboard, ScrollText, Settings, Store, Tag, Users,
  type LucideIcon,
} from 'lucide-react';

/**
 * Menu và bảng `route → permission` của Admin_Portal. Server vẫn là nơi quyết định cuối; menu và `RequirePermission`
 * chỉ để người dùng không thấy/không mở được màn hình mình không có quyền.
 * `permissions` là "một trong" (any-of); bỏ trống = mọi người dùng đã đăng nhập.
 * `ready: false` = route chưa có (làm ở phase sau), chưa đưa vào menu.
 */
export interface MenuItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Nhóm hiển thị trong sidebar và breadcrumb. */
  group?: string;
  permissions?: readonly string[];
  /** Huy hieu so ben phai nhan (vd so Lead moi). */
  badge?: 'newLeads';
  ready: boolean;
}

export const menu: readonly MenuItem[] = [
  { to: '/analytics', label: 'Tổng quan', icon: LayoutDashboard, group: 'Phân tích', permissions: ['Analytics.View'], ready: true },
  { to: '/brands', label: 'Thương hiệu', icon: Tag, group: 'Danh mục xe', permissions: ['Catalog.Edit'], ready: true },
  { to: '/models', label: 'Mẫu xe', icon: Car, group: 'Danh mục xe', permissions: ['Catalog.Edit'], ready: true },
  { to: '/leads', label: 'Lead', icon: Inbox, group: 'Bán hàng', permissions: ['Leads.View', 'Leads.Manage'], badge: 'newLeads', ready: true },
  { to: '/test-drives', label: 'Lịch lái thử', icon: CalendarClock, group: 'Bán hàng', permissions: ['Leads.View', 'Leads.Manage'], ready: true },
  { to: '/showrooms', label: 'Showroom', icon: Store, group: 'Hệ thống', permissions: ['Showrooms.Manage'], ready: true },
  { to: '/users', label: 'Người dùng & quyền', icon: Users, group: 'Hệ thống', permissions: ['Users.Manage'], ready: true },
  { to: '/settings', label: 'Cấu hình website', icon: Settings, group: 'Hệ thống', permissions: ['Settings.Manage'], ready: true },
  { to: '/audit-log', label: 'Audit log', icon: ScrollText, group: 'Hệ thống', permissions: ['AuditLog.View'], ready: true },
];

export function hasAnyPermission(
  owned: readonly string[],
  required?: readonly string[],
): boolean {
  return !required?.length || required.some((p) => owned.includes(p));
}

export function visibleMenu(owned: readonly string[]): MenuItem[] {
  return menu.filter((i) => i.ready && hasAnyPermission(owned, i.permissions));
}

/** Mục menu ứng với một path (khớp theo đoạn đầu), hoặc `undefined` nếu không có. */
export function menuItemForPath(pathname: string): MenuItem | undefined {
  const seg = '/' + (pathname.split('/')[1] ?? '');
  return menu.find((i) => i.to === seg);
}

/** Permission cần cho một path (khớp theo tiền tố đoạn đầu), hoặc `undefined` nếu route không giới hạn. */
export function permissionsForPath(pathname: string): readonly string[] | undefined {
  return menuItemForPath(pathname)?.permissions;
}