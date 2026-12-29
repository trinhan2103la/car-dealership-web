import 'server-only';
import { cache } from 'react';
import { bffGetJson } from '@/lib/bff/public-fetch';
import { parsePublicCars, type PublicCar } from '@/lib/public-catalog';

/** Xe nổi bật trang chủ (Req 1.4–1.6): cache 60 s + tag `catalog`; lỗi hoặc rỗng thì `[]`, khu tự ẩn. */
export const getHomeCars = cache(async (): Promise<PublicCar[]> =>
  parsePublicCars(await bffGetJson('/api/public/home-cars', { tags: ['catalog'] })),
);
