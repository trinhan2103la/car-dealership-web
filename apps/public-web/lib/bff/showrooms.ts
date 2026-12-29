import 'server-only';
import { cache } from 'react';
import { bffGetJson } from '@/lib/bff/public-fetch';
import { parsePublicShowrooms, type PublicShowroom } from '@/lib/public-showrooms';

/**
 * Showroom Active, A→Z: cache 60 s + tag `showrooms` (ADR-010); `cache()` để một request chỉ gọi BFF một lần.
 * Lỗi thì `[]`: khu Showroom tự ẩn (Req 1.8).
 */
export const getPublicShowrooms = cache(async (): Promise<PublicShowroom[]> =>
  parsePublicShowrooms(await bffGetJson('/api/public/showrooms', { tags: ['showrooms'] })),
);
