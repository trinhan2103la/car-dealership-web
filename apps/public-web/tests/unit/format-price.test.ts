import { displayPrice, formatCardPrice, formatPriceRange, formatPriceShort, formatVnd, parseVnd } from '@/lib/format-price';

describe('formatVnd / parseVnd', () => {
  it.each([
    [1, '1 ₫'],
    [999, '999 ₫'],
    [1000, '1.000 ₫'],
    [458_000_000, '458.000.000 ₫'],
    [100_000_000_000, '100.000.000.000 ₫'],
  ])('%i → %s', (value, text) => {
    expect(formatVnd(value)).toBe(text);
    expect(parseVnd(text)).toBe(value);
  });

  it('không chứa khoảng trắng không ngắt (NBSP)', () => {
    expect(formatVnd(458_000_000)).not.toContain('\u00a0');
  });

  it('parseVnd bỏ ký tự lạ; không có chữ số thì undefined', () => {
    expect(parseVnd(' 500.000.000 đ ')).toBe(500_000_000);
    expect(parseVnd('abc')).toBeUndefined();
    expect(parseVnd('')).toBeUndefined();
  });
});

describe('khoảng giá và hiển thị giá', () => {
  it('rút gọn triệu và tỷ', () => {
    expect(formatPriceShort(458_000_000)).toBe('458 triệu');
    expect(formatPriceShort(1_200_000_000)).toBe('1,2 tỷ');
    expect(formatPriceShort(1_000_000_000)).toBe('1 tỷ');
  });

  it('min = max thì một giá đầy đủ; khác nhau thì khoảng', () => {
    expect(formatPriceRange(458_000_000, 458_000_000)).toBe('458.000.000 ₫');
    expect(formatPriceRange(458_000_000, 545_000_000)).toBe('458 triệu – 545 triệu');
  });

  it('cờ giá liên hệ hoặc chưa có giá → "Liên hệ", không có chữ số', () => {
    expect(displayPrice({ referencePrice: 820_000_000, contactForPrice: true })).toBe('Liên hệ');
    expect(displayPrice({ referencePrice: undefined, contactForPrice: false })).toBe('Liên hệ');
    expect(displayPrice({ referencePrice: 545_000_000, contactForPrice: false })).toBe('545.000.000 ₫');
  });

  it('thẻ xe: chưa có giá → Liên hệ; một giá → đầy đủ; khoảng giá → "Từ …"', () => {
    expect(formatCardPrice(undefined, undefined)).toBe('Liên hệ');
    expect(formatCardPrice(458_000_000, 458_000_000)).toBe('458.000.000 ₫');
    expect(formatCardPrice(458_000_000, undefined)).toBe('458.000.000 ₫');
    expect(formatCardPrice(458_000_000, 700_000_000)).toBe('Từ 458 triệu');
  });
});