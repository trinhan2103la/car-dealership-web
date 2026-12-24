import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Clock, MapPin, Phone } from 'lucide-react';
import { LeadCta } from '@/components/leads/lead-cta';
import { getPublicSettings } from '@/lib/bff/settings';
import { getPublicShowrooms } from '@/lib/bff/showrooms';
import { formatPhoneDisplay, telHref } from '@/lib/phone';
import { absoluteUrl } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Liên hệ',
  description: 'Gọi hotline, đến showroom hoặc gửi yêu cầu để được tư vấn mẫu xe phù hợp.',
  alternates: { canonical: absoluteUrl('/lien-he') },
};

const card = 'flex flex-col gap-2 rounded-2xl border bg-card p-6 outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50';

/**
 * Trang liên hệ (Req 22): hotline và địa chỉ lấy từ Website_Setting công khai, link tới danh sách showroom.
 * Form liên hệ (Lead) thuộc P6: khi `FEATURE_LEADS=false` chỉ có nhãn "Sắp ra mắt", không có route form.
 */
export default async function ContactPage() {
  const [settings, showrooms] = await Promise.all([getPublicSettings(), getPublicShowrooms()]);
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="rounded-sm hover:text-foreground">
          Trang chủ
        </Link>
        <ChevronRight aria-hidden="true" className="size-4" />
        <span aria-current="page" className="text-foreground">
          Liên hệ
        </span>
      </nav>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">Liên hệ với chúng tôi</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">Chọn cách phù hợp nhất. Chúng tôi phản hồi trong giờ làm việc.</p>

      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {settings.hotline ? (
          <li>
            <a href={telHref(settings.hotline)} className={card}>
              <Phone aria-hidden="true" className="size-6 text-primary" />
              <h2 className="text-lg font-semibold">Gọi hotline</h2>
              <p className="font-semibold tabular-nums">{formatPhoneDisplay(settings.hotline)}</p>
            </a>
          </li>
        ) : null}
        <li>
          <Link href="/showroom" className={card}>
            <MapPin aria-hidden="true" className="size-6 text-primary" />
            <h2 className="text-lg font-semibold">Đến showroom</h2>
            <p className="font-semibold">{showrooms.length > 0 ? `${showrooms.length} showroom đang mở` : 'Xem danh sách showroom'}</p>
            <p className="text-sm text-muted-foreground">Xem địa chỉ và giờ mở cửa</p>
          </Link>
        </li>
      </ul>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section aria-labelledby="h-company" className="rounded-2xl border bg-card p-6">
          <h2 id="h-company" className="text-lg font-semibold">
            Thông tin công ty
          </h2>
          <ul className="mt-3 grid gap-3 text-sm">
            {settings.companyAddress ? (
              <li className="flex gap-2">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                {settings.companyAddress}
              </li>
            ) : null}
            {settings.hotline ? (
              <li className="flex gap-2">
                <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="tabular-nums">{formatPhoneDisplay(settings.hotline)}</span>
              </li>
            ) : null}
            <li className="flex gap-2">
              <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              Giờ làm việc từng showroom xem ở trang Showroom
            </li>
          </ul>
        </section>
        <section aria-labelledby="h-message" className="rounded-2xl border bg-card p-6">
          <h2 id="h-message" className="text-lg font-semibold">
            Gửi tin nhắn tới showroom
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">Biểu mẫu mở trong hộp thoại, giữ nguyên dữ liệu khi có lỗi.</p>
          <LeadCta label="Mở biểu mẫu liên hệ" kind="showroom-contact" />
        </section>
      </div>
    </div>
  );
}