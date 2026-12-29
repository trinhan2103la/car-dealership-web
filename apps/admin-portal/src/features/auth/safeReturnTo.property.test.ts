import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { safeReturnTo } from './safeReturnTo';

/**
 * Property 32 (task 6.5, Req 26.9, 26.10): đường dẫn quay lại sau đăng nhập chỉ giữ path NỘI BỘ; mọi thứ khác về "/".
 * Oracle độc lập: dựng URL bằng trình phân tích URL của runtime trên một origin giả rồi kiểm origin còn nguyên, cộng các
 * luật riêng (không "\", không ký tự điều khiển, không trang /login).
 */
const ORIGIN = 'https://admin.example.test';

function isInternal(value: string): boolean {
  if (!value.startsWith('/')) return false;
  if (value.includes('\\')) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;
  let url: URL;
  try {
    url = new URL(value, ORIGIN);
  } catch {
    return false;
  }
  if (url.origin !== ORIGIN) return false;
  if (url.pathname === '/login' || url.pathname.startsWith('/login/')) return false;
  return true;
}

const segment = fc.stringMatching(/^[a-z0-9-]{1,12}$/);
const internalPath = fc
  .tuple(fc.array(segment, { minLength: 1, maxLength: 4 }), fc.option(fc.stringMatching(/^[a-z]{1,6}=[a-z0-9%]{0,8}$/)))
  .map(([parts, q]) => `/${parts.join('/')}${q ? `?${q}` : ''}`)
  .filter((p) => !p.startsWith('/login'));

const hostile = fc.oneof(
  internalPath.map((p) => `/${p}`), // "//evil..."
  segment.map((h) => `//${h}.example.com/x`),
  segment.map((h) => `/\\${h}.example.com`),
  segment.map((h) => `\\\\${h}.example.com`),
  fc.constantFrom('https:', 'http:', 'javascript:', 'data:', 'HTTPS:').chain((s) => segment.map((h) => `${s}//${h}.com`)),
  internalPath.map((p) => ` ${p}`),
  internalPath.map((p) => `\t${p}`),
  internalPath.map((p) => `${p}\n`),
  segment.map((h) => `/%2F%2F${h}.com`),
  segment.map((h) => `%2F%2F${h}.com`),
  fc.constantFrom('/login', '/login?returnTo=/x', '/login/', ''),
  fc.string(),
);

describe('Property 32: safeReturnTo chỉ giữ path nội bộ', () => {
  it('path nội bộ hợp lệ được giữ nguyên', () => {
    fc.assert(
      fc.property(internalPath, (p) => {
        expect(safeReturnTo(p)).toBe(p);
      }),
      { numRuns: 2000 },
    );
  });

  it('kết quả luôn là path nội bộ: hoặc giữ nguyên đầu vào, hoặc "/"', () => {
    fc.assert(
      fc.property(fc.oneof(internalPath, hostile), (value) => {
        const out = safeReturnTo(value);
        expect(out === value || out === '/').toBe(true);
        expect(new URL(out, ORIGIN).origin).toBe(ORIGIN);
        expect(out.startsWith('//')).toBe(false);
        expect(out.includes('\\')).toBe(false);
      }),
      { numRuns: 3000 },
    );
  });

  it('giữ nguyên khi và chỉ khi oracle URL coi là nội bộ', () => {
    fc.assert(
      fc.property(fc.oneof(internalPath, hostile), (value) => {
        expect(safeReturnTo(value) === value && value !== '/').toBe(isInternal(value) && value !== '/');
      }),
      { numRuns: 3000 },
    );
  });

  it('giá trị không phải chuỗi luôn về "/"', () => {
    fc.assert(
      fc.property(fc.oneof(fc.integer(), fc.boolean(), fc.constant(null), fc.constant(undefined), fc.object()), (v) => {
        expect(safeReturnTo(v)).toBe('/');
      }),
    );
  });
});
