/**
 * URL ảnh xe từ khóa lưu trữ. Core lưu 3 biến thể webp mỗi ảnh: `{carModelId không gạch}/{khóa}-{sm|md|lg}.webp`
 * (sm 480, md 960, lg 1600 px). `imageBase` là URL gốc công khai của bucket (xem `imageBaseUrl()`).
 */
export interface CarImage {
  src: string;
  srcSet: string;
}

/** Khóa do Core sinh là UUID không gạch; chặn mọi ký tự lạ trước khi đưa vào URL. */
const SAFE_KEY = /^[A-Za-z0-9]+$/;

/**
 * `maxSize: 'md'` bỏ bản lg khỏi srcset: dùng cho chỗ ảnh không bao giờ rộng quá ~700 px CSS (thẻ xe). Nếu để lg, điện
 * thoại DPR 3 với `sizes=100vw` sẽ chọn bản 1600 px (~250 KB) thay vì 960 px (~100 KB), tốn egress của bucket ảnh.
 */
export function carImage(
  imageBase: string | null | undefined,
  carId: string,
  key: string | undefined,
  { maxSize = 'lg' }: { maxSize?: 'md' | 'lg' } = {},
): CarImage | undefined {
  if (!imageBase || !key || !SAFE_KEY.test(key)) {
    return undefined;
  }
  const folder = carId.replace(/-/g, '').toLowerCase();
  if (!SAFE_KEY.test(folder)) {
    return undefined;
  }
  const url = (size: 'sm' | 'md' | 'lg') => `${imageBase}/${folder}/${key}-${size}.webp`;
  const srcSet = [`${url('sm')} 480w`, `${url('md')} 960w`, ...(maxSize === 'lg' ? [`${url('lg')} 1600w`] : [])].join(', ');
  return { src: url('md'), srcSet };
}
