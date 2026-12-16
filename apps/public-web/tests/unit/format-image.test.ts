import { carImage } from '@/lib/car-image';
import { formatCardPrice, formatPriceFull, formatPriceShort } from '@/lib/format';

describe('format giá', () => {
  it('rút gọn triệu và tỷ', () => {
    expect(formatPriceShort(458_000_000)).toBe('458 triệu');
    expect(formatPriceShort(1_200_000_000)).toBe('1,2 tỷ');
    expect(formatPriceShort(1_000_000_000)).toBe('1 tỷ');
  });

  it('đầy đủ có dấu chấm ngăn cách và ký hiệu ₫', () => {
    expect(formatPriceFull(458_000_000)).toBe('458.000.000 ₫');
  });

  it('thẻ xe: chưa có giá → Liên hệ; một giá → đầy đủ; khoảng giá → "Từ …"', () => {
    expect(formatCardPrice(undefined, undefined)).toBe('Liên hệ');
    expect(formatCardPrice(458_000_000, 458_000_000)).toBe('458.000.000 ₫');
    expect(formatCardPrice(458_000_000, undefined)).toBe('458.000.000 ₫');
    expect(formatCardPrice(458_000_000, 700_000_000)).toBe('Từ 458 triệu');
  });
});

describe('carImage', () => {
  const base = 'https://x.supabase.co/storage/v1/object/public/vehicle-images';
  const id = '3A24DAE8-72BE-4E9D-4C25-889A08A320C7';

  it('ghép URL theo {carModelId không gạch}/{khóa}-{size}.webp và srcset 3 kích thước', () => {
    const img = carImage(base, id, 'abc123');
    expect(img?.src).toBe(`${base}/3a24dae872be4e9d4c25889a08a320c7/abc123-md.webp`);
    expect(img?.srcSet).toContain('abc123-sm.webp 480w');
    expect(img?.srcSet).toContain('abc123-lg.webp 1600w');
  });

  it('thiếu cấu hình, thiếu khóa hoặc khóa có ký tự lạ thì không có ảnh', () => {
    expect(carImage(null, id, 'abc')).toBeUndefined();
    expect(carImage(base, id, undefined)).toBeUndefined();
    expect(carImage(base, id, '../secret')).toBeUndefined();
    expect(carImage(base, id, 'a/b')).toBeUndefined();
  });
});