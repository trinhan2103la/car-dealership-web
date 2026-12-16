import Link from 'next/link';
import { getPublicBrands } from '@/lib/bff/brands';
import { SectionHead } from './section-head';

/** Thương hiệu Active có ≥ 1 mẫu xe Published, A→Z (Req 1.2–1.3). Không có thì ẩn cả khu. */
export async function BrandRow() {
  const brands = await getPublicBrands();
  if (brands.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="home-brands" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHead id="home-brands" title="Thương hiệu" description="Chọn thương hiệu bạn quan tâm" />
      <ul className="flex snap-x gap-3 overflow-x-auto pb-2">
        {brands.map((brand) => (
          <li key={brand.id} className="snap-start">
            <Link
              href={{ pathname: '/xe', query: { brand: brand.slug } }}
              className="flex min-h-11 min-w-36 flex-col items-center gap-2 rounded-2xl border bg-card p-4 text-center transition-colors duration-200 outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span
                aria-hidden="true"
                className="grid size-11 place-items-center rounded-xl bg-secondary text-lg font-extrabold text-secondary-foreground"
              >
                {brand.name.charAt(0).toUpperCase()}
              </span>
              <span className="font-semibold">{brand.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}