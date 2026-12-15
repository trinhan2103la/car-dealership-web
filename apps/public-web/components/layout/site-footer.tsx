import Link from 'next/link';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { getPublicSettings } from '@/lib/bff/settings';
import { formatPhoneDisplay, telHref } from '@/lib/phone';
import type { PublicSettings } from '@/lib/public-settings';
import { LEGAL_NAV, MAIN_NAV, SITE_NAME } from '@/lib/site';
import { BrandMark } from './brand-mark';

/** Server Component: dùng chung kết quả `getPublicSettings()` với header (React `cache`, một lần gọi BFF mỗi request). */
export async function SiteFooter() {
  const settings = await getPublicSettings();
  return <SiteFooterView settings={settings} year={new Date().getFullYear()} />;
}

/** Tên mạng xã hội để hiển thị: `facebook` → `Facebook`. Không vẽ logo thương hiệu đoán bừa (dùng chữ). */
function networkLabel(network: string): string {
  return network.charAt(0).toUpperCase() + network.slice(1);
}

const footerLink =
  'inline-flex min-h-11 items-center rounded-sm text-sm text-slate-300 transition-colors duration-200 hover:text-white outline-none focus-visible:ring-[3px] focus-visible:ring-white/60 sm:min-h-0 sm:py-1';

export function SiteFooterView({ settings, year }: { settings: PublicSettings; year: number }) {
  return (
    <footer className="mt-auto bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8 lg:py-16">
        <section aria-label="Giới thiệu" className="md:col-span-5">
          <BrandMark logoUrl={settings.logo} tone="inverted" />
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            {settings.homeDescription ?? 'Danh mục mẫu xe, giá tham khảo và hệ thống showroom trên toàn quốc.'}
          </p>
          {settings.socialLinks.length > 0 ? (
            <ul className="mt-6 flex flex-wrap gap-2">
              {settings.socialLinks.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm text-slate-200 transition-colors duration-200 hover:border-white/40 hover:text-white outline-none focus-visible:ring-[3px] focus-visible:ring-white/60"
                  >
                    {networkLabel(link.network)}
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                    <span className="sr-only">(mở trong tab mới)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <nav aria-label="Liên kết chân trang" className="md:col-span-3">
          <h2 className="text-sm font-semibold tracking-wide text-white">Khám phá</h2>
          <ul className="mt-4 space-y-1 sm:space-y-2">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={footerLink}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-label="Liên hệ" className="md:col-span-4">
          <h2 className="text-sm font-semibold tracking-wide text-white">Liên hệ</h2>
          <address className="mt-4 space-y-3 not-italic">
            {settings.hotline ? (
              <a href={telHref(settings.hotline)} className={`${footerLink} gap-2`}>
                <Phone aria-hidden="true" className="size-4 shrink-0 text-slate-400" />
                <span>
                  Hotline: <span className="font-medium tabular-nums text-white">{formatPhoneDisplay(settings.hotline)}</span>
                </span>
              </a>
            ) : null}
            {settings.companyAddress ? (
              <p className="flex gap-2 text-sm leading-relaxed">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <span>{settings.companyAddress}</span>
              </p>
            ) : null}
            <Link href="/showroom" className={footerLink}>
              Tìm showroom gần bạn
            </Link>
          </address>
        </section>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {year} {SITE_NAME}. Giá xe trên website là giá tham khảo.
          </p>
          <ul className="flex gap-4">
            {LEGAL_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`${footerLink} text-xs text-slate-400`}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
