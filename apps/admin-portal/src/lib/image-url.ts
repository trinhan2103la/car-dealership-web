/**
 * URL ảnh xe công khai: `{base}/{carModelId không gạch}/{storageKey}-{sm|md|lg}.webp` (cùng quy ước Public_Website).
 * `VITE_IMAGE_BASE_URL` là URL gốc của bucket; thiếu thì trả `undefined` và UI hiện khung giữ chỗ.
 */
export type ImageSize = 'sm' | 'md' | 'lg';
const SAFE = /^[A-Za-z0-9]+$/;

export function imageUrl(
  carModelId: string,
  storageKey: string | undefined,
  size: ImageSize = 'sm',
  base: string | undefined = import.meta.env.VITE_IMAGE_BASE_URL,
): string | undefined {
  const folder = carModelId.replace(/-/g, '').toLowerCase();
  if (!base || !storageKey || !SAFE.test(storageKey) || !SAFE.test(folder)) return undefined;
  return `${base.replace(/\/+$/, '')}/${folder}/${storageKey}-${size}.webp`;
}