import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ChevronRight, MapPin, Phone } from 'lucide-react';
import { CarCard } from '@/components/catalog/car-card';
import { Gallery } from '@/components/cars/gallery';
import { SpecGroups } from '@/components/cars/spec-groups';
import { VariantList } from '@/components/cars/variant-list';
import { CarDetailTracker } from '@/components/analytics/CarDetailTracker';
import { LeadCta } from '@/components/leads/lead-cta';
import { getCarDetail } from '@/lib/bff/cars';
import { getHomeCars } from '@/lib/bff/home-cars';
import { getPublicSettings } from '@/lib/bff/settings';
import { getPublicShowrooms } from '@/lib/bff/showrooms';
import { carImage } from '@/lib/car-image';
import { coverOf, imageAlt, summarizeKeySpecs, truncateText } from '@/lib/car-detail-view';
import { formatPriceRange, formatVnd } from '@/lib/format-price';
import { formatPhoneDisplay, telHref } from '@/lib/phone';
import type { PublicCarDetail } from '@/lib/public-catalog';
import { imageBaseUrl } from '@/lib/server-env';
import { absoluteUrl } from '@/lib/site-url';

type Props = PageProps<'/xe/[brandSlug]/[modelSlug]'>;

/**
 * ISR theo yêu cầu: không dựng sẵn trang nào lúc build (tránh build phụ thuộc BFF đang ngủ), lượt xem đầu tiên của mỗi
 * xe render rồi được cache như trang tĩnh; làm mới theo `revalidate` 60 s của các lượt gọi BFF và theo tag `catalog`.
 * Không trả `[]` thì Next coi route là động và render lại ở mọi lượt xem.
 */
export async function generateStaticParams(): Promise<{ brandSlug: string; modelSlug: string }[]> {
  return [];
}

/** Gói JSON-LD an toàn trong thẻ script: `<` được escape để không thoát khỏi thẻ. */
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

function metaDescription(car: PublicCarDetail): string {
  const fallback = `${car.brandName} ${car.name}: giá tham khảo, các phiên bản và thông số kỹ thuật.`;
  return truncateText(car.description ?? fallback, 160);
}

/** Title có Brand + CarModel, description ≤ 160, canonical tuyệt đối không query, OG image tuyệt đối (Req 3.10). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brandSlug, modelSlug } = await params;
  const result = await getCarDetail(brandSlug, modelSlug);
  if (result.kind !== 'found') {
    return { title: 'Không tìm thấy xe', robots: { index: false } };
  }
  const car = result.car;
  const canonical = absoluteUrl(`/xe/${car.brandSlug}/${car.slug}`);
  const cover = carImage(imageBaseUrl(), car.id, coverOf(car.images)?.storageKey);
  const title = `${car.brandName} ${car.name}`;
  const description = metaDescription(car);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      images: cover ? [{ url: cover.src.replace('-md.webp', '-lg.webp'), alt: imageAlt(car.brandName, car.name, coverOf(car.images)?.alt) }] : undefined,
    },
  };
}

export default async function CarDetailPage({ params }: Props) {
  const { brandSlug, modelSlug } = await params;
  const result = await getCarDetail(brandSlug, modelSlug);
  if (result.kind === 'not-found') {
    notFound();
  }
  if (result.kind === 'error') {
    // BFF không trả lời: để error.tsx hiện "Thử lại" thay vì nói nhầm là xe không tồn tại.
    throw new Error('Không tải được thông tin xe');
  }
  if (result.kind === 'redirect') {
    // Slug cũ → 308 một bước sang Slug hiện tại (Req 3.9; 308 thay 301 để trang được cache tĩnh, Google xử lý như 301).
    // Trang ISR không đọc query string nên đích redirect không mang theo query.
    permanentRedirect(result.path);
  }

  const car = result.car;
  const imageBase = imageBaseUrl();
  const [settings, showrooms, featured] = await Promise.all([getPublicSettings(), getPublicShowrooms(), getHomeCars()]);
  const keySpecs = summarizeKeySpecs(car.variants);
  const leadCar = { id: car.id, name: `${car.brandName} ${car.name}` };
  const priced = car.minPrice !== undefined;
  const related = featured.filter((c) => c.id !== car.id).slice(0, 4);
  const cover = coverOf(car.images);
  const coverImg = carImage(imageBase, car.id, cover?.storageKey);
  const prices = car.variants.filter((v) => !v.contactForPrice && v.referencePrice !== undefined).map((v) => v.referencePrice as number);

  const structured = {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: `${car.brandName} ${car.name}`,
    brand: { '@type': 'Brand', name: car.brandName },
    description: metaDescription(car),
    url: absoluteUrl(`/xe/${car.brandSlug}/${car.slug}`),
    image: coverImg ? [coverImg.src.replace('-md.webp', '-lg.webp')] : undefined,
    offers:
      prices.length > 0
        ? {
            '@type': 'AggregateOffer',
            priceCurrency: 'VND',
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
          }
        : undefined,
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <CarDetailTracker carModelId={car.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="rounded-sm hover:text-foreground">
          Trang chủ
        </Link>
        <ChevronRight aria-hidden="true" className="size-4" />
        <Link href="/xe" className="rounded-sm hover:text-foreground">
          Mẫu xe
        </Link>
        <ChevronRight aria-hidden="true" className="size-4" />
        <Link href={{ pathname: '/xe', query: { brand: car.brandSlug } }} className="rounded-sm hover:text-foreground">
          {car.brandName}
        </Link>
        <ChevronRight aria-hidden="true" className="size-4" />
        <span aria-current="page" className="text-foreground">
          {car.name}
        </span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <Gallery carId={car.id} brandName={car.brandName} modelName={car.name} images={car.images} imageBase={imageBase} />
        <aside aria-label="Thông tin chính" className="flex flex-col gap-5 rounded-2xl border bg-card p-6 lg:self-start">
          <div>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{car.brandName}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{car.name}</h1>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Giá tham khảo</p>
            <p className="text-2xl font-bold tabular-nums">
              {priced ? formatPriceRange(car.minPrice as number, car.maxPrice ?? (car.minPrice as number)) : 'Liên hệ'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Chưa gồm chi phí lăn bánh. Giá chỉ mang tính tham khảo.</p>
          </div>
          {keySpecs.length > 0 ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              {keySpecs.map((s) => (
                <div key={s.label}>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                  <dd className="text-sm font-semibold">{s.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <div className="grid gap-2">
            <LeadCta label="Nhận tư vấn và báo giá" kind="consultation" car={leadCar} size="lg" />
            <LeadCta label="Đăng ký lái thử" kind="test-drive" car={leadCar} variant="outline" size="lg" />
          </div>
          {settings.hotline ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone aria-hidden="true" className="size-4" />
              Hotline{' '}
              <a href={telHref(settings.hotline)} className="font-semibold text-foreground tabular-nums hover:underline">
                {formatPhoneDisplay(settings.hotline)}
              </a>
            </p>
          ) : null}
        </aside>
      </div>

      <nav aria-label="Mục trong trang" className="mt-10 flex gap-6 overflow-x-auto border-b text-sm font-medium">
        {[
          ['#intro', 'Giới thiệu'],
          ['#variants', 'Phiên bản và giá'],
          ['#specs', 'Thông số'],
          ['#showroom', 'Showroom'],
        ].map(([href, label]) => (
          <a key={href} href={href} className="py-3 whitespace-nowrap text-muted-foreground hover:text-foreground">
            {label}
          </a>
        ))}
      </nav>

      {car.description ? (
        <section id="intro" aria-labelledby="h-intro" className="scroll-mt-20 pt-10">
          <h2 id="h-intro" className="text-2xl font-bold tracking-tight">
            Giới thiệu
          </h2>
          <p className="mt-3 max-w-3xl whitespace-pre-line text-muted-foreground">{car.description}</p>
        </section>
      ) : null}

      <section id="variants" aria-labelledby="h-variants" className="scroll-mt-20 pt-10">
        <h2 id="h-variants" className="text-2xl font-bold tracking-tight">
          Phiên bản và giá tham khảo
        </h2>
        <p className="mt-1 mb-4 text-muted-foreground">Chỉ hiển thị phiên bản đang được xuất bản.</p>
        <VariantList variants={car.variants} car={leadCar} />
      </section>

      <section id="specs" aria-labelledby="h-specs" className="scroll-mt-20 pt-10">
        <h2 id="h-specs" className="mb-4 text-2xl font-bold tracking-tight">
          Thông số kỹ thuật
        </h2>
        <SpecGroups variants={car.variants} />
      </section>

      {showrooms.length > 0 ? (
        <section id="showroom" aria-labelledby="h-showroom" className="scroll-mt-20 pt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 id="h-showroom" className="text-2xl font-bold tracking-tight">
              Xem xe tại showroom
            </h2>
            <Link href="/showroom" className="text-sm font-semibold text-primary hover:underline">
              Tất cả showroom
            </Link>
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {showrooms.slice(0, 3).map((s) => (
              <li key={s.id} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
                <h3 className="font-semibold">{s.name}</h3>
                <p className="flex gap-2 text-sm">
                  <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  {s.address}
                </p>
                <LeadCta label="Đặt lịch lái thử" kind="test-drive" car={leadCar} showroomId={s.id} variant="outline" size="sm" className="mt-auto self-start" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section aria-labelledby="h-related" className="pt-10">
          <h2 id="h-related" className="mb-4 text-2xl font-bold tracking-tight">
            Có thể bạn quan tâm
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((c) => (
              <li key={c.id} className="flex">
                <CarCard car={c} imageBase={imageBase} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {/* Giá đầy đủ cho trình đọc màn hình khi khoảng giá rút gọn ("458 triệu – 545 triệu"). */}
      {priced ? (
        <p className="sr-only">
          Giá tham khảo từ {formatVnd(car.minPrice as number)} đến {formatVnd(car.maxPrice ?? (car.minPrice as number))}.
        </p>
      ) : null}
    </div>
  );
}