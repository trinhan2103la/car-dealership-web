import { ShieldCheck } from 'lucide-react';
import { getPublicBrands } from '@/lib/bff/brands';
import { getPublicSettings } from '@/lib/bff/settings';
import { getPublicShowrooms } from '@/lib/bff/showrooms';
import { QuickSearch } from './quick-search';

/**
 * Khu đầu trang (Req 1.1, 1.10). Banner lấy từ Website_Setting; chưa cấu hình thì chỉ còn khối chữ, không để khung trống.
 * Số liệu lấy từ dữ liệu thật; số nào bằng 0 hoặc chưa tải được thì không hiển thị.
 */
export async function Hero() {
  const [settings, brands, showrooms] = await Promise.all([getPublicSettings(), getPublicBrands(), getPublicShowrooms()]);
  const banner = settings.banners[0];
  const stats = [
    { value: brands.length, label: 'Thương hiệu' },
    { value: showrooms.length, label: 'Showroom đang mở' },
  ].filter((s) => s.value > 0);

  return (
    <section aria-labelledby="home-title" className="overflow-hidden bg-linear-to-b from-slate-950 to-slate-900 text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:py-20">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm text-slate-200">
            <ShieldCheck aria-hidden="true" className="size-4" />
            Giá tham khảo · Showroom trên toàn quốc
          </span>
          <h1 id="home-title" className="mt-5 text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
            {settings.homeTitle ?? 'Tìm chiếc xe phù hợp với bạn và gia đình'}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-slate-300">
            {settings.homeDescription ??
              'Danh mục mẫu xe từ nhiều thương hiệu, giá tham khảo minh bạch và hệ thống showroom gần bạn.'}
          </p>
          <QuickSearch brands={brands} />
          {stats.length > 0 ? (
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-sm text-slate-400">{s.label}</dt>
                  <dd className="text-2xl font-bold tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
        {banner ? (
          <div className="aspect-[16/10] overflow-hidden rounded-3xl border border-white/10 bg-slate-800 shadow-2xl">
            {/* Banner là URL https do quản trị nhập (đã lọc ở parsePublicSettings), kích thước không biết trước nên dùng <img>. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={banner.imageUrl} alt={banner.title ?? ''} width={1280} height={800} fetchPriority="high" className="size-full object-cover" />
          </div>
        ) : null}
      </div>
    </section>
  );
}