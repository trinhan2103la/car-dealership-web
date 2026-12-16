const VND = new Intl.NumberFormat('vi-VN');

/** `458000000` → `458 triệu`; từ 1000 triệu trở lên → `1,2 tỷ`. */
export function formatPriceShort(value: number): string {
  if (value >= 1_000_000_000) {
    return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value / 1_000_000_000)} tỷ`;
  }
  return `${VND.format(Math.round(value / 1_000_000))} triệu`;
}

/** `458000000` → `458.000.000 ₫`. */
export function formatPriceFull(value: number): string {
  return `${VND.format(value)} ₫`;
}

/** Giá hiển thị trên thẻ xe: một giá thì ghi đầy đủ, có khoảng giá thì `Từ …`, chưa có giá thì `Liên hệ`. */
export function formatCardPrice(min: number | undefined, max: number | undefined): string {
  if (min === undefined) {
    return 'Liên hệ';
  }
  return max === undefined || max === min ? formatPriceFull(min) : `Từ ${formatPriceShort(min)}`;
}
