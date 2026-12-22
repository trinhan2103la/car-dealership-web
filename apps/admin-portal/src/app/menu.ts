/**
 * Menu và bảng `route → permission` của Admin_Portal. Server vẫn là nơi quyết định cuối; menu và `RequirePermission`
 * chỉ để người dùng không thấy/không mở được màn hình mình không có quyền.
 * `permissions` là "một trong" (any-of); bỏ trống = mọi người dùng đã đăng nhập.
 * `ready: false` = route chưa có (làm ở phase sau), chưa đưa vào menu.
 */
export interface MenuItem {
  to: string;
  label: string;
  permissions?: readonly string[];
  ready: boolean;
}

export const menu: readonly MenuItem[] = [
  { to: '/', label: 'Trang chủ', ready: true },
  { to: '/brands', label: 'Hãng xe', permissions: ['Catalog.Edit'], ready: true },
  { to: '/models', label: 'Mẫu xe', permissions: ['Catalog.Edit'], ready: true },
  { to: '/showrooms', label: 'Showroom', permissions: ['Showrooms.Manage'], ready: true },
  { to: '/leads', label: 'Khách hàng quan tâm', permissions: ['Leads.View', 'Leads.Manage'], ready: false },
  { to: '/test-drives', label: 'Lịch lái thử', permissions: ['Leads.View', 'Leads.Manage'], ready: false },
  { to: '/users', label: 'Người dùng', permissions: ['Users.Manage'], ready: true },
  { to: '/roles', label: 'Ma trận quyền', permissions: ['Users.Manage'], ready: true },
  { to: '/settings', label: 'Cấu hình website', permissions: ['Settings.Manage'], ready: true },
  { to: '/audit-log', label: 'Nhật ký thao tác', permissions: ['AuditLog.View'], ready: true },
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

/** Permission cần cho một path (khớp theo tiền tố đoạn đầu), hoặc `undefined` nếu route không giới hạn. */
export function permissionsForPath(pathname: string): readonly string[] | undefined {
  const seg = '/' + (pathname.split('/')[1] ?? '');
  return menu.find((i) => i.to === seg)?.permissions;
}