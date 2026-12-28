/** Ngay dang `YYYY-MM-DD` (lich Gregorian, khong mui gio). Cac ham o day la ham thuan, chay tren so ngay UTC. */
const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** So ngay ke tu 1970-01-01 cua mot chuoi `YYYY-MM-DD` hop le; `null` khi sai dinh dang hoac ngay khong ton tai (vd 2026-02-30). */
export function dayNumber(value: string): number | null {
  const m = ISO_DATE.exec(value);
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(ms);
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) return null;
  return ms / DAY_MS;
}

export function fromDayNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** Cong `days` ngay (am = lui) vao mot ngay `YYYY-MM-DD` hop le. */
export function addDays(value: string, days: number): string {
  const n = dayNumber(value);
  if (n === null) throw new RangeError(`Invalid date: ${value}`);
  return fromDayNumber(n + days);
}

const VN_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Ngay hom nay theo gio Viet Nam (GMT+7), dang `YYYY-MM-DD`. */
export function todayVn(now: Date = new Date()): string {
  return VN_DATE.format(now);
}

/** Preset 7/30/90 ngay: `days` ngay ket thuc o hom nay (gom hai bien). */
export function presetRange(days: number, today: string): { from: string; to: string } {
  return { from: addDays(today, -(days - 1)), to: today };
}
