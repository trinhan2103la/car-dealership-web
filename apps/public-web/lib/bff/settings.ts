import 'server-only';
import { cache } from 'react';
import { EMPTY_SETTINGS, parsePublicSettings, type PublicSettings } from '@/lib/public-settings';
import { bffBaseUrl } from '@/lib/server-env';

/** Header/footer không được chờ BFF đang cold start (tới ~60 s): quá thời gian thì dùng nội dung mặc định. */
const SETTINGS_TIMEOUT_MS = 5_000;

/**
 * Website_Setting công khai: cache 60 s + tag `settings` (ADR-010); `cache()` để header/footer chung một request chỉ gọi BFF một lần.
 * Mọi lỗi hoặc thiếu cấu hình trả {@link EMPTY_SETTINGS}.
 */
export const getPublicSettings = cache(async (): Promise<PublicSettings> => {
  const base = bffBaseUrl();
  if (!base) {
    return EMPTY_SETTINGS;
  }

  try {
    const response = await fetch(`${base}/api/public/settings`, {
      next: { revalidate: 60, tags: ['settings'] },
      signal: AbortSignal.timeout(SETTINGS_TIMEOUT_MS),
    });
    if (!response.ok) {
      return EMPTY_SETTINGS;
    }

    return parsePublicSettings(await response.json());
  } catch {
    return EMPTY_SETTINGS;
  }
});
