/** Cookie định danh khách ẩn danh (Req 18.3): first-party, UUID v4 ngẫu nhiên, không gắn với danh tính. */
export const VISITOR_COOKIE = 'cdp_vid';
export const VISITOR_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuidV4(value: string): boolean {
  return UUID_V4.test(value);
}

function readCookie(name: string): string | undefined {
  for (const part of document.cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      return rest.join('=');
    }
  }
  return undefined;
}

function randomUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Dự phòng cho trình duyệt cũ / ngữ cảnh không an toàn (HTTP): v4 từ getRandomValues.
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Đọc `cdp_vid`; chưa có hoặc sai định dạng thì tạo mới và ghi cookie 365 ngày (`SameSite=Lax`, `Secure` khi HTTPS).
 * Chỉ gọi ở trình duyệt (trong effect/handler), không bao giờ khi SSR. Trả `undefined` nếu trình duyệt chặn cookie.
 */
export function getOrCreateVisitorId(): string | undefined {
  try {
    const existing = readCookie(VISITOR_COOKIE);
    if (existing && isUuidV4(existing)) {
      return existing;
    }
    const id = randomUuidV4();
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${VISITOR_COOKIE}=${id}; Max-Age=${VISITOR_COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
    return readCookie(VISITOR_COOKIE) === id ? id : undefined;
  } catch {
    return undefined;
  }
}