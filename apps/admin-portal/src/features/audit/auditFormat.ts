/** Hiển thị theo Asia/Ho_Chi_Minh (UTC+7); server trả UTC (có thể thiếu hậu tố Z). */
const FORMAT = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
});

export function formatOccurredAt(iso: string): string {
  const hasZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(iso);
  const d = new Date(hasZone ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime()) ? iso : FORMAT.format(d);
}

export function formatValue(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v;
  return JSON.stringify(v);
}

export const ENTITY_TYPES = ['Brand', 'CarModel', 'CarVariant', 'VehicleImage', 'Showroom', 'SiteSettings', 'AdminUser'] as const;
export const ACTIONS = ['Create', 'Update', 'ChangeStatus', 'Delete'] as const;