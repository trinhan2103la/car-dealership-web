/** URL ảnh xe từ khóa lưu trữ: `{carModelId không gạch}/{khóa}-{sm|md|lg}.webp` (480/960/1600 px); `imageBase` xem `imageBaseUrl()`. */
export interface CarImage {
  src: string;
  srcSet: string;
}

/** Khóa do Core sinh là UUID không gạch; chặn mọi ký tự lạ trước khi đưa vào URL. */
const SAFE_KEY = /^[A-Za-z0-9]+$/;

/** `maxSize: 'md'` bỏ bản lg khỏi srcset cho ảnh không rộng quá ~700 px CSS (thẻ xe); nếu giữ lg, điện thoại DPR 3 tải ~250 KB thay vì ~100 KB. */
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
