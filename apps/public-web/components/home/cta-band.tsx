import Link from 'next/link';
import { Phone } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import { getPublicSettings } from '@/lib/bff/settings';
import { formatPhoneDisplay, telHref } from '@/lib/phone';

/**
 * Kêu gọi hành động cuối trang. Nút "Nhận tư vấn" / "Đăng ký lái thử" (form Lead) thêm ở P6 khi `FEATURE_LEADS` bật;
 * tới lúc đó dùng hotline (nếu có) và link tới danh sách showroom.
 */
export async function CtaBand() {
  const { hotline } = await getPublicSettings();
  return (
    <section aria-labelledby="home-cta" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-slate-950 p-8 text-white md:flex-row md:items-center">
        <div>
          <h2 id="home-cta" className="text-2xl font-bold tracking-tight">
            Chưa chắc nên chọn xe nào?
          </h2>
          <p className="mt-1 text-slate-300">Liên hệ để được chuyên viên tư vấn theo nhu cầu và ngân sách của bạn.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {hotline ? (
            <Button asChild size="lg" variant="secondary">
              <a href={telHref(hotline)}>
                <Phone aria-hidden="true" />
                Gọi {formatPhoneDisplay(hotline)}
              </a>
            </Button>
          ) : null}
          <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">
            <Link href="/showroom">Tìm showroom</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}