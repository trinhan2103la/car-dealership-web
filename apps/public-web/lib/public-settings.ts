/**
 * Website_Setting công khai (Req 16.9) như BFF `GET /api/public/settings` trả về. Khóa chưa đặt thì VẮNG MẶT.
 * Hàm parse thuần (không fetch) để dùng chung cho server và test.
 */
export interface SiteBanner {
  imageUrl: string;
  title?: string;
  linkUrl?: string;
}

export interface SocialLink {
  network: string;
  url: string;
}

export interface PublicSettings {
  logo?: string;
  favicon?: string;
  banners: SiteBanner[];
  homeTitle?: string;
  homeDescription?: string;
  hotline?: string;
  companyAddress?: string;
  socialLinks: SocialLink[];
  seoTitle?: string;
  seoDescription?: string;
}

/** Giá trị khi BFF chưa trả lời được (cold start, lỗi mạng): giao diện vẫn hiển thị với nội dung mặc định. */
export const EMPTY_SETTINGS: PublicSettings = { banners: [], socialLinks: [] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

/** Chỉ nhận URL https (Core_API đã validate; đây là lớp phòng thủ trước khi đưa vào `href`/`src`). */
const httpsUrl = (value: unknown): string | undefined => {
  const candidate = text(value);
  if (!candidate) {
    return undefined;
  }

  try {
    return new URL(candidate).protocol === 'https:' ? candidate : undefined;
  } catch {
    return undefined;
  }
};

/** Dữ liệu ngoài là `unknown`: đọc từng khóa đã biết, bỏ mọi thứ sai kiểu. Không bao giờ ném. */
export function parsePublicSettings(body: unknown): PublicSettings {
  if (!isRecord(body)) {
    return EMPTY_SETTINGS;
  }

  const banners = Array.isArray(body.banners)
    ? body.banners.filter(isRecord).flatMap((b): SiteBanner[] => {
        const imageUrl = httpsUrl(b.imageUrl);
        return imageUrl ? [{ imageUrl, title: text(b.title), linkUrl: httpsUrl(b.linkUrl) }] : [];
      })
    : [];

  const socialLinks = Array.isArray(body.socialLinks)
    ? body.socialLinks.filter(isRecord).flatMap((l): SocialLink[] => {
        const network = text(l.network);
        const url = httpsUrl(l.url);
        return network && url ? [{ network, url }] : [];
      })
    : [];

  return {
    logo: httpsUrl(body.logo),
    favicon: httpsUrl(body.favicon),
    banners,
    homeTitle: text(body.homeTitle),
    homeDescription: text(body.homeDescription),
    hotline: text(body.hotline),
    companyAddress: text(body.companyAddress),
    socialLinks,
    seoTitle: text(body.seoTitle),
    seoDescription: text(body.seoDescription),
  };
}
