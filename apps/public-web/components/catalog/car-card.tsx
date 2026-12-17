import Link from 'next/link';
import { VehicleImage } from '@/components/cars/vehicle-image';
import { carImage } from '@/lib/car-image';
import { formatCardPrice } from '@/lib/format-price';
import type { PublicCar } from '@/lib/public-catalog';

/** Tỉ lệ cố định (16/10) cho khung ảnh nên không có CLS dù ảnh tải chậm hoặc chưa có. */
const IMAGE_SIZES = '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw';

/**
 * Thẻ xe dùng ở trang chủ và danh sách `/xe`. Cả thẻ là một link tới trang chi tiết.
 * `imageBase` truyền từ Server Component cha (xem `imageBaseUrl()`); thiếu thì hiện ảnh giữ chỗ.
 */
export function CarCard({ car, imageBase }: { car: PublicCar; imageBase?: string | null }) {
  // Thẻ xe rộng tối đa ~700 px CSS: bản md (960 px) đủ nét cả trên màn DPR 2–3, không cần lg.
  const image = carImage(imageBase, car.id, car.coverStorageKey, { maxSize: 'md' });
  const tags = [car.bodyTypes[0], car.fuels[0], car.transmissions[0]].filter((t): t is string => Boolean(t));
  const price = formatCardPrice(car.minPrice, car.maxPrice);

  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm transition-shadow duration-200 focus-within:ring-[3px] focus-within:ring-ring/50 hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <VehicleImage
          image={image}
          alt={car.coverAlt ?? `${car.brandName} ${car.name}`}
          sizes={IMAGE_SIZES}
          className="transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{car.brandName}</p>
          <h3 className="mt-0.5 text-lg font-semibold tracking-tight">
            <Link
              href={`/xe/${car.brandSlug}/${car.slug}`}
              className="outline-none after:absolute after:inset-0 after:content-['']"
            >
              {car.name}
            </Link>
          </h3>
        </div>
        {tags.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Thông số chính">
            {tags.map((tag) => (
              <li key={tag} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-auto pt-1">
          <span className="block text-xs text-muted-foreground">Giá tham khảo</span>
          <span className="text-base font-bold tabular-nums">{price}</span>
        </p>
      </div>
    </article>
  );
}
