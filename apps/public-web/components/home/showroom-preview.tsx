import Link from 'next/link';
import { MapPin, Phone } from 'lucide-react';
import { getPublicShowrooms } from '@/lib/bff/showrooms';
import { formatPhoneDisplay, telHref } from '@/lib/phone';
import { SectionHead } from './section-head';

/** Tối đa 3 showroom Active, A→Z (Req 1.7). Không có thì ẩn cả khu (Req 1.8). */
const MAX_PREVIEW = 3;

export async function ShowroomPreview() {
  const showrooms = (await getPublicShowrooms()).slice(0, MAX_PREVIEW);
  if (showrooms.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="home-showrooms" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHead
        id="home-showrooms"
        title="Showroom của chúng tôi"
        description="Ghé thăm và xem xe trực tiếp"
        href="/showroom"
        linkLabel="Tất cả showroom"
      />
      <ul className="grid gap-4 md:grid-cols-3">
        {showrooms.map((s) => (
          <li key={s.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
            <h3 className="text-lg font-semibold">{s.name}</h3>
            <p className="flex gap-2 text-sm">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span>{s.address}</span>
            </p>
            {s.phone ? (
              <p className="flex gap-2 text-sm">
                <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <a href={telHref(s.phone)} className="rounded-sm tabular-nums underline-offset-4 hover:underline">
                  {formatPhoneDisplay(s.phone)}
                </a>
              </p>
            ) : null}
            <Link
              href={s.province ? { pathname: '/showroom', query: { province: s.province } } : '/showroom'}
              className="mt-auto inline-flex min-h-10 items-center rounded-sm text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Xem giờ mở cửa
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}