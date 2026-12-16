import { CarCard } from '@/components/catalog/car-card';
import { getHomeCars } from '@/lib/bff/home-cars';
import { imageBaseUrl } from '@/lib/server-env';
import { SectionHead } from './section-head';

/** Tối đa 8 xe nổi bật (Req 1.4–1.5); Core đã chọn xe, ở đây chỉ chặn lại số lượng. Rỗng thì ẩn cả khu (Req 1.6). */
const MAX_FEATURED = 8;

export async function FeaturedCars() {
  const cars = (await getHomeCars()).slice(0, MAX_FEATURED);
  if (cars.length === 0) {
    return null;
  }
  const imageBase = imageBaseUrl();
  return (
    <section aria-labelledby="home-featured" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHead
        id="home-featured"
        title="Xe nổi bật"
        description="Những mẫu xe được quan tâm nhiều nhất"
        href="/xe"
        linkLabel="Xem tất cả mẫu xe"
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cars.map((car) => (
          <li key={car.id} className="flex">
            <CarCard car={car} imageBase={imageBase} />
          </li>
        ))}
      </ul>
    </section>
  );
}