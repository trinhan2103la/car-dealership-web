import 'server-only';

/**
 * Biến môi trường chỉ đọc ở server. Không có tiền tố NEXT_PUBLIC_ nên không bao giờ vào bundle trình duyệt;
 * `server-only` làm build lỗi nếu file này bị import từ Client Component.
 */

/** URL gốc của BFF (không có `/` cuối), hoặc null nếu chưa cấu hình. */
export function bffBaseUrl(): string | null {
  const value = process.env.BFF_INTERNAL_URL?.trim();
  return value ? value.replace(/\/+$/, '') : null;
}
/**
 * URL gốc công khai của bucket ảnh xe (không có / cuối), hoặc null nếu chưa cấu hình / không phải https.
 * Ví dụ Supabase: https://<project>.supabase.co/storage/v1/object/public/vehicle-images.
 * Ảnh xe nằm ở {IMAGE_PUBLIC_BASE_URL}/{carModelId không gạch}/{coverStorageKey}-{sm|md|lg}.webp.
 */
export function imageBaseUrl(): string | null {
  const value = process.env.IMAGE_PUBLIC_BASE_URL?.trim().replace(/\/+$/, '');
  return value && value.startsWith('https://') ? value : null;
}

/** Secret của POST /api/revalidate (header `x-revalidate-secret`), trùng `REVALIDATE_SECRET` của BFF. Chưa đặt thì null: route từ chối mọi yêu cầu. */
export function revalidateSecret(): string | null {
  const value = process.env.REVALIDATE_SECRET?.trim();
  return value ? value : null;
}