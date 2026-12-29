/**
 * Chỉ nhận path nội bộ bắt đầu bằng "/", không "//" (chặn open redirect); không hợp lệ → "/".
 * Từ chối thêm "\" (một số trình duyệt coi như "/"), ký tự điều khiển/khoảng trắng đầu và trang /login.
 */
export function safeReturnTo(value: unknown): string {
  if (typeof value !== 'string') return '/';
  if (!value.startsWith('/') || value.startsWith('//')) return '/';
  // eslint-disable-next-line no-control-regex
  if (value.includes('\\') || /[\u0000-\u001f\u007f]/.test(value)) return '/';
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/login/')) return '/';
  return value;
}

/** Đường dẫn đăng nhập sau khi phiên hết hạn, giữ lại path + query hiện tại. */
export function loginUrlForExpiredSession(pathWithQuery: string): string {
  const returnTo = safeReturnTo(pathWithQuery);
  const qs = new URLSearchParams();
  if (returnTo !== '/') qs.set('returnTo', returnTo);
  qs.set('expired', '1');
  return `/login?${qs.toString()}`;
}