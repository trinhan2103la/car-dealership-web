import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

/** Ngày 239 (Req 21.1): header bảo mật của Public_Website khai báo trong next.config.ts. */
describe('header bảo mật của Public_Website', () => {
  it('mọi đường dẫn có frame-ancestors self, nosniff và Referrer-Policy an toàn', async () => {
    const rules = await nextConfig.headers!();
    const all = rules.find((r) => r.source === '/:path*');
    expect(all).toBeDefined();
    const byKey = Object.fromEntries(all!.headers.map((h) => [h.key.toLowerCase(), h.value]));
    expect(byKey['content-security-policy']).toBe("frame-ancestors 'self'");
    expect(byKey['x-content-type-options']).toBe('nosniff');
    expect(byKey['referrer-policy']).not.toMatch(/unsafe-url|no-referrer-when-downgrade/);
    expect(byKey['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });

  it('không lộ X-Powered-By', () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
