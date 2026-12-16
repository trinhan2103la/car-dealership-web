/**
 * Định dạng giá VND (Req 3.5, 3.6). Tự nhóm chữ số bằng dấu chấm thay vì `Intl.NumberFormat('vi-VN')` vì Intl chèn
 * khoảng trắng không ngắt (NBSP) trước `₫` nên không khớp mẫu `458.000.000 ₫`.
 */
const GROUP = /\B(?=(\d{3})+(?!\d))/g;

/** `458000000` → `458.000.000 ₫`. */
export function formatVnd(value: number): string {
  return `${String(Math.trunc(value)).replace(GROUP, '.')} ₫`;
}

/** Ngược lại với {@link formatVnd}: bỏ mọi ký tự không phải chữ số. Không có chữ số nào thì `undefined`. */
export function parseVnd(text: string): number | undefined {
  const digits = text.replace(/\D/g, '');
  return digits === '' ? undefined : Number(digits);
}

/** `458000000` → `458 triệu`; từ 1.000 triệu trở lên → `1,2 tỷ`. */
export function formatPriceShort(value: number): string {
  if (value >= 1_000_000_000) {
    return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value / 1_000_000_000)} tỷ`;
  }
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(value / 1_000_000))} triệu`;
}

/** Khoảng giá của một mẫu xe: bằng nhau thì một giá đầy đủ, khác nhau thì `458 triệu – 545 triệu` (Req 2.4). */
export function formatPriceRange(min: number, max: number): string {
  return min === max ? formatVnd(min) : `${formatPriceShort(min)} – ${formatPriceShort(max)}`;
}

/** Giá một phiên bản: cờ giá liên hệ hoặc chưa có giá thì `Liên hệ`, tuyệt đối không hiện số tiền khi có cờ (Req 3.6). */
export function displayPrice(variant: { referencePrice?: number; contactForPrice: boolean }): string {
  if (variant.contactForPrice || variant.referencePrice === undefined) {
    return 'Liên hệ';
  }
  return formatVnd(variant.referencePrice);
}

/** Giá trên thẻ xe: chưa có giá `Liên hệ`; một giá đầy đủ; có khoảng giá thì `Từ …`. */
export function formatCardPrice(min: number | undefined, max: number | undefined): string {
  if (min === undefined) {
    return 'Liên hệ';
  }
  return max === undefined || max === min ? formatVnd(min) : `Từ ${formatPriceShort(min)}`;
}