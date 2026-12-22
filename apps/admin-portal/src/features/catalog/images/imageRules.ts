import { LIMITS } from '@/lib/limits';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Kiểm sớm ở client để người dùng khỏi chờ; server vẫn kiểm lại (kích thước, định dạng thật, độ phân giải). */
export function validateImageFile(file: { name: string; size: number; type: string }): string | undefined {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) return `${file.name}: chỉ nhận JPEG, PNG hoặc WebP.`;
  if (file.size <= 0) return `${file.name}: file rỗng.`;
  if (file.size > LIMITS.imageMaxBytes) return `${file.name}: vượt 5 MB.`;
  return undefined;
}

export function altError(alt: string): string | undefined {
  const n = alt.trim().length;
  return n >= LIMITS.imageAltMin && n <= LIMITS.imageAltMax
    ? undefined
    : `Mô tả ảnh (alt) cần từ ${LIMITS.imageAltMin} đến ${LIMITS.imageAltMax} ký tự.`;
}

/** Dời phần tử `from` tới vị trí `to` (không đổi mảng gốc). Chỉ số ngoài khoảng → trả bản sao nguyên vẹn. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const copy = [...list];
  if (from < 0 || from >= copy.length || to < 0 || to >= copy.length || from === to) return copy;
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item!);
  return copy;
}