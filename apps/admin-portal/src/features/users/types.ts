export const ROLES = ['SuperAdmin', 'ContentEditor', 'SalesStaff', 'Viewer'] as const;
export type RoleName = (typeof ROLES)[number];

export const ROLE_LABELS: Record<RoleName, string> = {
  SuperAdmin: 'Quản trị viên cao nhất',
  ContentEditor: 'Biên tập nội dung',
  SalesStaff: 'Nhân viên bán hàng',
  Viewer: 'Người xem báo cáo',
};

export interface AdminUser {
  id: string;
  email: string;
  isActive: boolean;
  roles: string[];
  concurrencyStamp: string;
  creationTime: string;
}