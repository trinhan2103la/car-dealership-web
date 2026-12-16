import 'server-only';
import { cache } from 'react';
import { bffGetJson } from '@/lib/bff/public-fetch';
import { parsePublicBrands, type PublicBrand } from '@/lib/public-catalog';

/** Thương hiệu Active có ≥ 1 mẫu xe Published, A→Z (Req 1.2–1.3). Cache 60 s + tag `catalog`. Lỗi thì `[]`: khu tự ẩn. */
export const getPublicBrands = cache(async (): Promise<PublicBrand[]> =>
  parsePublicBrands(await bffGetJson('/api/public/brands', { tags: ['catalog'] })),
);
