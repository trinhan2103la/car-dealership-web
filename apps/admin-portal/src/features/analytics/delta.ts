import { addDays, dayNumber } from './dates';
import type { Delta } from './MetricCard';
import type { DashboardFilterState } from './types';

const PCT = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Khoang ngay ngay truoc khoang dang chon, cung do dai (vd 30 ngay -> 30 ngay lien truoc). */
export function previousRange(from: string, to: string): { from: string; to: string } | null {
  const a = dayNumber(from);
  const b = dayNumber(to);
  if (a === null || b === null || b < a) return null;
  const length = b - a + 1;
  const prevTo = addDays(from, -1);
  return { from: addDays(prevTo, -(length - 1)), to: prevTo };
}

export function previousFilters(f: DashboardFilterState): DashboardFilterState | null {
  const r = previousRange(f.from, f.to);
  return r ? { ...f, ...r } : null;
}

function direction(diff: number): Delta['direction'] {
  return diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
}

/** % thay doi theo so dem. Ky truoc bang 0 hoac thieu so lieu thi khong the tinh -> 
ull (khong hien dong chenh lech). */
export function countDelta(current: number | null | undefined, previous: number | null | undefined): Delta | null {
  if (current == null || previous == null || previous === 0) return null;
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.round(pct * 10) / 10;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return { text: sign + PCT.format(Math.abs(rounded)) + '%', direction: direction(rounded) };
}

/** Conversion_Rate thay doi theo diem phan tram (+0,2đ). */
export function pointDelta(current: number | null | undefined, previous: number | null | undefined): Delta | null {
  if (current == null || previous == null) return null;
  const diff = Math.round((current - previous) * 10) / 10;
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : '';
  return { text: sign + PCT.format(Math.abs(diff)) + 'đ', direction: direction(diff) };
}