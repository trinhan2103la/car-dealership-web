/** Normalized_Phone `+84` + 9 chữ số (do Core_API chuẩn hóa). */
const NORMALIZED_PHONE = /^\+84(\d{9})$/;

/** `+84900000100` → `0900 000 100` để hiển thị. Chuỗi không đúng dạng thì trả nguyên văn. */
export function formatPhoneDisplay(normalized: string): string {
  const match = NORMALIZED_PHONE.exec(normalized);
  if (!match) {
    return normalized;
  }

  const local = `0${match[1]}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

/** Giá trị cho `href="tel:..."`. */
export function telHref(normalized: string): string {
  return `tel:${normalized}`;
}
