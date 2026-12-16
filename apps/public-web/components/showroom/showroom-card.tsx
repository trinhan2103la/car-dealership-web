import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import { LeadCta } from '@/components/leads/lead-cta';
import { formatPhoneDisplay, telHref } from '@/lib/phone';
import type { PublicShowroom } from '@/lib/public-showrooms';
import { DAYS, directionsUrl, formatHours, isOpenNow, vietnamNow } from '@/lib/showroom-view';

const link =
  'rounded-sm underline-offset-4 hover:underline outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** `now` truyền từ trang để test cố định được giờ. */
export function ShowroomCard({ showroom, now }: { showroom: PublicShowroom; now: Date }) {
  const open = isOpenNow(showroom.openingHours, now);
  const today = vietnamNow(now).day;
  const directions = directionsUrl(showroom);

  return (
    <article className="flex flex-col gap-4 rounded-xl border bg-card p-5 text-card-foreground shadow-sm sm:p-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{showroom.name}</h2>
          {showroom.province ? <p className="mt-0.5 text-sm text-muted-foreground">{showroom.province}</p> : null}
        </div>
        {open === undefined ? null : (
          <span
            className={
              open
                ? 'shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800'
                : 'shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700'
            }
          >
            {open ? 'Đang mở cửa' : 'Đã đóng cửa'}
          </span>
        )}
      </header>

      <ul className="space-y-2 text-sm">
        <li className="flex gap-2">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span>{showroom.address}</span>
        </li>
        {showroom.phone ? (
          <li className="flex gap-2">
            <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <a href={telHref(showroom.phone)} className={`${link} tabular-nums`}>
              {formatPhoneDisplay(showroom.phone)}
            </a>
          </li>
        ) : null}
        {showroom.email ? (
          <li className="flex gap-2">
            <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <a href={`mailto:${showroom.email}`} className={`${link} break-all`}>
              {showroom.email}
            </a>
          </li>
        ) : null}
      </ul>

      {showroom.openingHours.length > 0 ? (
        <details className="group">
          <summary className="inline-flex min-h-10 cursor-pointer items-center text-sm font-semibold text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            Giờ mở cửa 7 ngày
          </summary>
          <table className="mt-2 w-full text-sm">
            <caption className="sr-only">Giờ mở cửa theo múi giờ Việt Nam (UTC+7)</caption>
            <tbody>
              {DAYS.map(({ key, label }) => {
                const entry = showroom.openingHours.find((h) => h.day === key);
                const text = formatHours(entry);
                return (
                  <tr key={key} className={key === today ? 'bg-primary/5 font-medium' : undefined}>
                    <th scope="row" className="py-1.5 pr-4 pl-2 text-left font-normal">
                      {label}
                    </th>
                    <td className={`py-1.5 pr-2 tabular-nums ${text === 'Đóng cửa' ? 'text-muted-foreground' : ''}`}>
                      {text}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </details>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <LeadCta label="Liên hệ showroom" size="sm" />
      </div>

      {directions ? (
        <div>
          <Button asChild variant="outline" size="sm">
            <a href={directions} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" />
              Chỉ đường
              <span className="sr-only">(mở trong tab mới)</span>
            </a>
          </Button>
        </div>
      ) : null}
    </article>
  );
}
