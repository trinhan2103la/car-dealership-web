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

/** Kết quả gọi BFF có phân biệt nguyên nhân, để giao diện chọn đúng hành động (Req 2.19: "Thử lại" hay "Đặt lại bộ lọc"). */
export type BffResult =
  | { status: 'ok'; data: unknown }
  /** BFF trả 400: tham số URL không hợp lệ. Thử lại không giúp ích, phải sửa tham số. */
  | { status: 'invalid' }
  | { status: 'not-found' }
  /** Chưa cấu hình, mạng, timeout, 5xx hoặc body không phải JSON. */
  | { status: 'error' };

/** Giống {@link bffGetJson} nhưng giữ lại loại lỗi. Timeout mặc định 10 s theo Req 2.19. */
export async function bffGetResult(
  path: string,
  options: { tags: string[]; revalidate?: number; timeoutMs?: number },
): Promise<BffResult> {
  const base = bffBaseUrl();
  if (!base) {
    return { status: 'error' };
  }
  try {
    const response = await fetch(`${base}${path}`, {
      next: { revalidate: options.revalidate ?? 60, tags: options.tags },
      signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
    });
    if (response.ok) {
      return { status: 'ok', data: (await response.json()) as unknown };
    }
    if (response.status === 404) {
      return { status: 'not-found' };
    }
    return { status: response.status === 400 ? 'invalid' : 'error' };
  } catch {
    return { status: 'error' };
  }
}