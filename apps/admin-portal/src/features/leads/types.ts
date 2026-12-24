import { useSuspenseQuery } from '@tanstack/react-query';
import { meQueryOptions } from '@/lib/auth';
export type LeadType = 'Consultation' | 'TestDrive' | 'ShowroomContact';
export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Closed'
  | 'Spam'
  | 'Registered'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled';
export type CancelSource = 'Customer' | 'Showroom';
/** Một dòng danh sách: SĐT/email đã che ở Core_API (Req 12.12). */
export interface LeadListItem {
  id: string;
  referenceCode: string;
  type: LeadType;
  status: LeadStatus;
  fullName: string;
  phoneMasked: string;
  emailMasked?: string | null;
  carModelId?: string | null;
  showroomId?: string | null;
  isPossibleDuplicate: boolean;
  preferredAt?: string | null;
  confirmedSlotAt?: string | null;
  creationTime: string;
}
export interface LeadHistory {
  id: string;
  createdAt: string;
  actorId?: string | null;
  actorEmail?: string | null;
  fromStatus?: LeadStatus | null;
  toStatus?: LeadStatus | null;
  note?: string | null;
}
export interface RelatedLead {
  id: string;
  referenceCode: string;
  type: LeadType;
  status: LeadStatus;
  creationTime: string;
}
export interface LeadDetail {
  id: string;
  referenceCode: string;
  type: LeadType;
  status: LeadStatus;
  fullName: string;
  phone: string;
  email?: string | null;
  message?: string | null;
  carModelId?: string | null;
  showroomId?: string | null;
  consentAt: string;
  consentVersion: string;
  isPossibleDuplicate: boolean;
  duplicateOfId?: string | null;
  preferredAt?: string | null;
  confirmedSlotAt?: string | null;
  registeredAt?: string | null;
  confirmedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  cancelSource?: CancelSource | null;
  concurrencyStamp: string;
  creationTime: string;
  allowedTargets: LeadStatus[];
  history: LeadHistory[];
  related: RelatedLead[];
}
export const TYPE_LABEL: Record<LeadType, string> = {
  Consultation: 'Yêu cầu tư vấn',
  TestDrive: 'Đăng ký lái thử',
  ShowroomContact: 'Liên hệ showroom',
};
export const STATUS_LABEL: Record<LeadStatus, string> = {
  New: 'Mới',
  Contacted: 'Đã liên hệ',
  Closed: 'Đã đóng',
  Spam: 'Spam',
  Registered: 'Đã đăng ký',
  Confirmed: 'Đã xác nhận',
  Completed: 'Hoàn thành',
  Cancelled: 'Đã hủy',
};
export const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'Closed', 'Spam'];
export const TEST_DRIVE_STATUSES: LeadStatus[] = ['Registered', 'Confirmed', 'Completed', 'Cancelled'];
const VN = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
/** Thời điểm UTC từ Core (có thể thiếu `Z`) → `dd/MM/yyyy HH:mm` theo GMT+7. */
export function formatVnTime(value?: string | null): string {
  if (!value) return '—';
  const iso = /[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? value : VN.format(d).replace(',', '');
}
/** `datetime-local` (giờ Việt Nam) → ISO có `+07:00`. */
export function localToVnIso(local: string): string | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(local);
  return m ? `${m[1]}T${m[2]}:00+07:00` : undefined;
}
/** ISO UTC → giá trị `datetime-local` theo giờ Việt Nam. */
export function vnIsoToLocal(value?: string | null): string {
  if (!value) return '';
  const iso = /[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;
  const d = new Date(Date.parse(iso) + 7 * 3600_000);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16);
}
/** Người dùng hiện tại có `Leads.Manage` không (ẩn thao tác ghi; server vẫn kiểm lần cuối). */
export function useCanManageLeads(): boolean {
  const { data } = useSuspenseQuery(meQueryOptions);
  return data.user.permissions.includes('Leads.Manage');
}
