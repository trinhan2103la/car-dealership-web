import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Slug cũ → HTTP 301 một bước sang Slug hiện tại, giữ nguyên query string (Req 3.9).
 * `permanentRedirect()` trong trang trả 308 nên không dùng cho trường hợp này. Chỉ chạy ở `/xe/:brandSlug/:modelSlug`.
 * Lỗi mạng, timeout hoặc Slug không tồn tại thì cho đi tiếp: trang tự quyết định 404 hay lỗi.
 */
const LOOKUP_TIMEOUT_MS = 5_000;
const SLUG_PATH = /^\/xe\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/;
const TARGET_PATH = /^\/xe\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function proxy(request: NextRequest) {
  const base = process.env.BFF_INTERNAL_URL?.trim().replace(/\/+$/, '');
  const match = SLUG_PATH.exec(request.nextUrl.pathname);
  if (!base || !match) {
    return NextResponse.next();
  }
  try {
    const response = await fetch(`${base}/api/public/cars/${match[1]}/${match[2]}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
    });
    if (response.ok) {
      const body = (await response.json()) as { redirect?: unknown };
      if (typeof body.redirect === 'string' && TARGET_PATH.test(body.redirect)) {
        return NextResponse.redirect(new URL(`${body.redirect}${request.nextUrl.search}`, request.url), 301);
      }
    }
  } catch {
    // Bỏ qua: trang chi tiết tự xử lý.
  }
  return NextResponse.next();
}

export const config = {
  matcher: '/xe/:brandSlug/:modelSlug',
};