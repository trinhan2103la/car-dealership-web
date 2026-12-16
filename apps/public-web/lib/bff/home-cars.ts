import 'server-only';
import { cache } from 'react';
import { bffGetJson } from '@/lib/bff/public-fetch';
import { parsePublicCars, type PublicCar } from '@/lib/public-catalog';

/**
 * Xe nổi bật trang chủ (Req 1.4–1.6). Cache 60 s + tag `catalog` (BFF revalidate tag này khi admin sửa Brand/CarModel/ảnh).
 * Lỗi hoặc chưa có xe thì `[]`: khu "Xe nổi bật" tự ẩn.
 */
export const getHomeCars = cache(async (): Promise<PublicCar[]> =>
  parsePublicCars(await bffGetJson('/api/public/home-cars', { tags: ['catalog'] })),
);
