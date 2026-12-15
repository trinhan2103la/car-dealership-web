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
