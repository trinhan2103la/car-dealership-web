/** URL ảnh xe công khai: `{base}/{carModelId không gạch}/{storageKey}-{sm|md|lg}.webp`; thiếu `VITE_IMAGE_BASE_URL` thì trả `undefined`. */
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