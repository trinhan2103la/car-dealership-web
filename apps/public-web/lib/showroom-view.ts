import type { DayHours, PublicShowroom } from '@/lib/public-showrooms';

/** Thứ tự và nhãn 7 ngày; khóa theo Core_API (`monday` … `sunday`). */
export const DAYS = [
  { key: 'monday', label: 'Thứ Hai' },
  { key: 'tuesday', label: 'Thứ Ba' },
  { key: 'wednesday', label: 'Thứ Tư' },
  { key: 'thursday', label: 'Thứ Năm' },
  { key: 'friday', label: 'Thứ Sáu' },
  { key: 'saturday', label: 'Thứ Bảy' },
  { key: 'sunday', label: 'Chủ Nhật' },
] as const;

export type DayKey = (typeof DAYS)[number]['key'];

/** Giờ mở cửa tính theo múi giờ Việt Nam (UTC+7), không phụ thuộc múi giờ máy chạy (Req 4.4). */
const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';

/** Tỉnh/thành có ≥ 1 showroom, A→Z (Req 4.3). */
export function provincesOf(showrooms: readonly PublicShowroom[]): string[] {
  const set = new Set<string>();
  for (const s of showrooms) {
    if (s.province) {
      set.add(s.province);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
}

/** `province` rỗng hoặc không có thì trả tất cả. Tỉnh không khớp thì trả mảng rỗng (trang hiện trạng thái rỗng). */
export function filterByProvince(showrooms: readonly PublicShowroom[], province: string | undefined): PublicShowroom[] {
  return province ? showrooms.filter((s) => s.province === province) : [...showrooms];
}

/** Ngày và giờ `HH:mm` hiện tại ở Việt Nam. */
export function vietnamNow(now: Date): { day: DayKey; time: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: VN_TIME_ZONE,
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { day: get('weekday').toLowerCase() as DayKey, time: `${get('hour')}:${get('minute')}` };
}

/** Giờ hiển thị của một ngày: `08:00 – 18:00` hoặc `Đóng cửa` (đóng hoặc thiếu giờ). */
export function formatHours(entry: DayHours | undefined): string {
  if (!entry || entry.closed || !entry.open || !entry.close) {
    return 'Đóng cửa';
  }
  return `${entry.open} – ${entry.close}`;
}

/** `true` / `false` nếu biết giờ hôm nay; `undefined` khi showroom chưa khai báo ngày này (không đoán). */
export function isOpenNow(hours: readonly DayHours[], now: Date): boolean | undefined {
  const { day, time } = vietnamNow(now);
  const today = hours.find((h) => h.day === day);
  if (!today) {
    return undefined;
  }
  if (today.closed || !today.open || !today.close) {
    return false;
  }
  return time >= today.open && time < today.close;
}

/** Link chỉ đường Google Maps; chỉ có khi showroom có đủ tọa độ (Req 4.5–4.6). */
export function directionsUrl(showroom: PublicShowroom): string | undefined {
  const { latitude, longitude } = showroom;
  if (latitude === undefined || longitude === undefined) {
    return undefined;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}
