import Link from 'next/link';
import { ArrowRight, Phone } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import { getPublicSettings } from '@/lib/bff/settings';
import { formatPhoneDisplay, telHref } from '@/lib/phone';
import type { PublicSettings } from '@/lib/public-settings';
import { MAIN_NAV } from '@/lib/site';
import { BrandMark } from './brand-mark';
import { MobileNav } from './mobile-nav';
import { NavLinks } from './nav-links';

/** Server Component: lấy Website_Setting (cache 60 s, tag `settings`) rồi render phần hiển thị. */
export async function SiteHeader() {
  const settings = await getPublicSettings();
  return <SiteHeaderView settings={settings} />;
}

/**
 * Phần hiển thị (đồng bộ, nhận props) để test được bằng Vitest.
 * Sticky, nền trong suốt nhẹ + blur; chiều cao cố định h-16 nên không cần bù padding (sticky không đè nội dung).
 */
export function SiteHeaderView({ settings }: { settings: PublicSettings }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <BrandMark logoUrl={settings.logo} />

        <nav aria-label="Điều hướng chính" className="ml-6 hidden md:block">
          <NavLinks items={MAIN_NAV} />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {settings.hotline ? (
            <Button asChild variant="ghost" className="hidden lg:inline-flex">
              <a href={telHref(settings.hotline)} aria-label={`Gọi hotline ${formatPhoneDisplay(settings.hotline)}`}>
                <Phone className="text-primary" />
                <span className="tabular-nums">{formatPhoneDisplay(settings.hotline)}</span>
              </a>
            </Button>
          ) : null}
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/xe">
              Xem mẫu xe
              <ArrowRight />
            </Link>
          </Button>
          <MobileNav hotline={settings.hotline} />
        </div>
      </div>
    </header>
  );
}
