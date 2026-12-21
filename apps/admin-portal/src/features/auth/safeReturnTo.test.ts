import { describe, expect, it } from 'vitest';
import { loginUrlForExpiredSession, safeReturnTo } from './safeReturnTo';

describe('safeReturnTo', () => {
  it.each([
    ['/catalog/models?page=2', '/catalog/models?page=2'],
    ['/', '/'],
    ['/cars/abc#x', '/cars/abc#x'],
  ])('giữ path nội bộ %s', (input, out) => expect(safeReturnTo(input)).toBe(out));

  it.each([
    '//evil.com', '/\\evil.com', '\\\\evil', 'https://evil.com', 'javascript:alert(1)',
    '/a\\b', '/a\nb', '/a\u0000b', ' /x', '', 'x', undefined, null, 42,
    '/login', '/login?returnTo=/x', '/login/x',
  ])('chặn %j', (input) => expect(safeReturnTo(input)).toBe('/'));
});

describe('loginUrlForExpiredSession', () => {
  it('mã hóa path + query và gắn expired=1', () => {
    expect(loginUrlForExpiredSession('/catalog/models?page=2')).toBe(
      '/login?returnTo=%2Fcatalog%2Fmodels%3Fpage%3D2&expired=1',
    );
  });
  it('returnTo xấu → chỉ expired=1', () => {
    expect(loginUrlForExpiredSession('//evil')).toBe('/login?expired=1');
  });
});