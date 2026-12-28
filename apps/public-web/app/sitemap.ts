import type { MetadataRoute } from 'next';
import { getSitemapEntries } from '@/lib/bff/cars';
import { absoluteUrl } from '@/lib/site-url';

/** Chỉ trang tĩnh công khai và CarModel Published (Req 6.5). Trang xe Hidden/Draft không bao giờ có mặt vì Core không trả về. */
const STATIC_PATHS = ['/', '/xe', '/showroom', '/lien-he', '/chinh-sach-quyen-rieng-tu'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cars = await getSitemapEntries();
  return [
    ...STATIC_PATHS.map((path) => ({ url: absoluteUrl(path) })),
    ...cars.map((c) => ({ url: absoluteUrl(c.path), lastModified: c.lastModified })),
  ];
}