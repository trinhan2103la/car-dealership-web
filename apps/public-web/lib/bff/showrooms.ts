import 'server-only';
import { cache } from 'react';
import { bffGetJson } from '@/lib/bff/public-fetch';
import { parsePublicShowrooms, type PublicShowroom } from '@/lib/public-showrooms';

/**
 * Showroom Active, A→Z (BFF đã sắp). Cache 60 s + tag `showrooms` (BFF revalidate tag này sau khi lưu, ADR-010).
 * `cache()` để header/footer/trang trong cùng một request chỉ gọi BFF một lần. Lỗi thì `[]`: khu Showroom tự ẩn (Req 1.8).
 */
export const getPublicShowrooms = cache(async (): Promise<PublicShowroom[]> =>
  parsePublicShowrooms(await bffGetJson('/api/public/showrooms', { tags: ['showrooms'] })),
);
