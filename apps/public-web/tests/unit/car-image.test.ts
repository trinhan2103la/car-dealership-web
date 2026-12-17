import { carImage } from '@/lib/car-image';

describe('carImage', () => {
  const base = 'https://x.supabase.co/storage/v1/object/public/vehicle-images';
  const id = '3A24DAE8-72BE-4E9D-4C25-889A08A320C7';

  it('ghép URL theo {carModelId không gạch}/{khóa}-{size}.webp và srcset 3 kích thước', () => {
    const img = carImage(base, id, 'abc123');
    expect(img?.src).toBe(`${base}/3a24dae872be4e9d4c25889a08a320c7/abc123-md.webp`);
    expect(img?.srcSet).toContain('abc123-sm.webp 480w');
    expect(img?.srcSet).toContain('abc123-lg.webp 1600w');
  });

  it("maxSize 'md' (thẻ xe): srcset chỉ có sm và md, không có lg", () => {
    const img = carImage(base, id, 'abc123', { maxSize: 'md' });
    expect(img?.srcSet).toBe(
      `${base}/3a24dae872be4e9d4c25889a08a320c7/abc123-sm.webp 480w, ${base}/3a24dae872be4e9d4c25889a08a320c7/abc123-md.webp 960w`,
    );
  });
  it('thiếu cấu hình, thiếu khóa hoặc khóa có ký tự lạ thì không có ảnh', () => {
    expect(carImage(null, id, 'abc')).toBeUndefined();
    expect(carImage(base, id, undefined)).toBeUndefined();
    expect(carImage(base, id, '../secret')).toBeUndefined();
    expect(carImage(base, id, 'a/b')).toBeUndefined();
  });
});