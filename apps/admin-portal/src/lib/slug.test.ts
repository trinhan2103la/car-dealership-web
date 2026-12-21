import { describe, expect, it } from 'vitest';
import { slugError, slugFromName } from './slug';

describe('slugFromName', () => {
  it.each([
    ['Toyota Land Cruiser', 'toyota-land-cruiser'],
    ['Đà Nẵng  Ô tô!', 'da-nang-o-to'],
    ['  Mazda3 2.0L  ', 'mazda3-2-0l'],
    ['!!!', ''],
    ['', ''],
  ])('%j → %j', (name, slug) => expect(slugFromName(name)).toBe(slug));
  it('cắt 100 ký tự và không kết thúc bằng "-"', () => {
    const s = slugFromName('a '.repeat(80));
    expect(s.length).toBeLessThanOrEqual(100);
    expect(s.endsWith('-')).toBe(false);
  });
});

describe('slugError', () => {
  it.each(['toyota', 'a', 'mazda-3', ' Toyota '])('hợp lệ %j', (v) => expect(slugError(v)).toBeUndefined());
  it.each(['', '-a', 'a-', 'a_b', 'xe máy', 'a'.repeat(101)])('không hợp lệ %j', (v) =>
    expect(slugError(v)).toBeTruthy(),
  );
});