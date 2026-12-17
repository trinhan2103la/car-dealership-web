'use client';

import type { DayHours } from '@/lib/public-showrooms';
import { DAYS, formatHours, isOpenNow, vietnamNow } from '@/lib/showroom-view';
import { useNow } from '@/lib/use-now';

/**
 * Nhãn "Đang mở cửa" / "Đã đóng cửa" tính theo giờ của trình duyệt (quy về UTC+7), không theo giờ lúc server render:
 * trang showroom là trang tĩnh (ISR) nên giờ của server có thể đã cũ. Trước khi có giờ thì không hiện nhãn.
 */
export function OpenBadge({ hours, now }: { hours: readonly DayHours[]; now?: Date }) {
  const current = useNow(now);
  const open = current ? isOpenNow(hours, current) : undefined;
  if (open === undefined) {
    return null;
  }
  return (
    <span
      className={
        open
          ? 'shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800'
          : 'shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700'
      }
    >
      {open ? 'Đang mở cửa' : 'Đã đóng cửa'}
    </span>
  );
}

/** Bảng giờ 7 ngày; dòng của hôm nay (theo giờ Việt Nam) được tô sau khi có giờ trình duyệt. */
export function HoursTable({ hours, now }: { hours: readonly DayHours[]; now?: Date }) {
  const current = useNow(now);
  const today = current ? vietnamNow(current).day : undefined;
  return (
    <table className="mt-2 w-full text-sm">
      <caption className="sr-only">Giờ mở cửa theo múi giờ Việt Nam (UTC+7)</caption>
      <tbody>
        {DAYS.map(({ key, label }) => {
          const text = formatHours(hours.find((h) => h.day === key));
          return (
            <tr key={key} className={key === today ? 'bg-primary/5 font-medium' : undefined}>
              <th scope="row" className="py-1.5 pr-4 pl-2 text-left font-normal">
                {label}
              </th>
              <td className={`py-1.5 pr-2 tabular-nums ${text === 'Đóng cửa' ? 'text-muted-foreground' : ''}`}>{text}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}