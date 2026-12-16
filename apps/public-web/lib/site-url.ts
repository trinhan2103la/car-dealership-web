/** URL gốc công khai của site (canonical, Open Graph, sitemap). Không có `/` cuối. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3001').replace(/\/+$/, '');
}

/** `/xe/toyota/vios` → URL tuyệt đối, không query string. */
export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}