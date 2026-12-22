import { LIMITS } from './limits';

const SLUG_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/** Gợi ý Slug từ tên: bỏ dấu (đ → d), chữ thường, mọi chuỗi ký tự ngoài [a-z0-9] thành một dấu "-". Giống Core_API. */
export function slugFromName(name: string): string {
  const plain = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();
  return plain
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.slugMax)
    .replace(/-+$/g, '');
}

/** Thông báo lỗi Slug (sau trim + chữ thường) hoặc `undefined` nếu hợp lệ. */
export function slugError(value: string): string | undefined {
  const s = value.trim().toLowerCase();
  if (!s) return 'Slug không được rỗng.';
  if (s.length > LIMITS.slugMax) return `Slug dài tối đa ${LIMITS.slugMax} ký tự.`;
  return SLUG_RE.test(s) ? undefined : "Slug chỉ gồm a-z, 0-9 và dấu '-', không bắt đầu hoặc kết thúc bằng '-'.";
}