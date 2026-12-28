import { vi } from 'vitest';

vi.mock('@/lib/bff/cars', () => ({
  getSitemapEntries: async () => [{ path: '/xe/toyota/vios', lastModified: new Date('2026-12-01T00:00:00Z') }],
}));

describe('sitemap / robots', () => {
  it('sitemap gồm trang tĩnh và CarModel Published, URL tuyệt đối', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain('http://localhost:3001/');
    expect(urls).toContain('http://localhost:3001/showroom');
    expect(urls).toContain('http://localhost:3001/chinh-sach-quyen-rieng-tu');
    expect(urls).not.toContain('http://localhost:3001/chinh-sach-bao-mat');
    expect(urls).toContain('http://localhost:3001/xe/toyota/vios');
    expect(urls.every((u) => u.startsWith('http'))).toBe(true);
  });

  it('robots chặn /api/ và trỏ tới sitemap', async () => {
    const { default: robots } = await import('@/app/robots');
    const r = robots();
    expect(r.rules).toMatchObject({ disallow: '/api/' });
    expect(r.sitemap).toBe('http://localhost:3001/sitemap.xml');
  });
});