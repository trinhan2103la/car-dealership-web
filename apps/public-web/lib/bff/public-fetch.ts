import 'server-only';
import { bffBaseUrl } from '@/lib/server-env';

/**
 * Gọi GET công khai tới BFF từ Server Component. Tất cả dữ liệu công khai (settings, showroom, thương hiệu, xe) đi đường này:
 * render trên server cho SEO, cache theo tag để BFF revalidate on-demand (ADR-010), không lộ URL BFF ra trình duyệt.
 *
 * Trả `null` khi chưa cấu hình BFF, lỗi mạng, timeout hoặc HTTP lỗi: caller đổi `null` thành giá trị rỗng
 * để khu đó tự ẩn, trang không bao giờ hỏng vì BFF đang cold start (tới ~60 s).
 */
export async function bffGetJson(
  path: string,
  options: { tags: string[]; revalidate?: number; timeoutMs?: number },
): Promise<unknown | null> {
  const base = bffBaseUrl();
  if (!base) {
    return null;
  }
  try {
    const response = await fetch(`${base}${path}`, {
      next: { revalidate: options.revalidate ?? 60, tags: options.tags },
      signal: AbortSignal.timeout(options.timeoutMs ?? 5_000),
    });
    return response.ok ? ((await response.json()) as unknown) : null;
  } catch {
    return null;
  }
}
