import { z } from 'zod';
import { normalizePhone } from '@/lib/phone';

export const DAYS = [
  ['monday', 'Thứ Hai'],
  ['tuesday', 'Thứ Ba'],
  ['wednesday', 'Thứ Tư'],
  ['thursday', 'Thứ Năm'],
  ['friday', 'Thứ Sáu'],
  ['saturday', 'Thứ Bảy'],
  ['sunday', 'Chủ nhật'],
] as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const dayHoursSchema = z.object({
  day: z.string(),
  closed: z.boolean(),
  open: z.string(),
  close: z.string(),
});

const optionalNumber = (label: string, min: number, max: number) =>
  z.string().refine((v) => {
    if (v.trim() === '') return true;
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max;
  }, `${label} phải là số từ ${min} đến ${max}.`);

export const showroomSchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên showroom.').max(150, 'Tên dài tối đa 150 ký tự.'),
  address: z.string().trim().min(1, 'Nhập địa chỉ.').max(300, 'Địa chỉ dài tối đa 300 ký tự.'),
  province: z.string().trim().min(1, 'Nhập tỉnh/thành.').max(100, 'Tối đa 100 ký tự.'),
  phone: z.string().refine((v) => normalizePhone(v) !== undefined, 'Số điện thoại không hợp lệ (ví dụ 0912 345 678).'),
  email: z.string().trim().max(254, 'Tối đa 254 ký tự.').refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Email không hợp lệ.'),
  latitude: optionalNumber('Vĩ độ', -90, 90),
  longitude: optionalNumber('Kinh độ', -180, 180),
  openingHours: z.array(dayHoursSchema).length(7),
});

export type ShowroomFormValues = z.infer<typeof showroomSchema>;

/** Lỗi theo ngày: đóng cả ngày thì bỏ qua giờ; ngược lại cần đủ giờ mở/đóng đúng HH:mm và mở < đóng. */
export function dayErrors(hours: ShowroomFormValues['openingHours']): Record<string, string> {
  const out: Record<string, string> = {};
  for (const h of hours) {
    if (h.closed) continue;
    if (!TIME.test(h.open) || !TIME.test(h.close)) out[h.day] = 'Nhập giờ mở và giờ đóng.';
    else if (h.open >= h.close) out[h.day] = 'Giờ mở phải trước giờ đóng.';
  }
  return out;
}

export const defaultHours = (): ShowroomFormValues['openingHours'] =>
  DAYS.map(([day]) => ({ day, closed: false, open: '08:00', close: '18:00' }));