import { z } from 'zod';
import { normalizePhone } from '@/lib/phone';

export const SETTINGS_LIMITS = {
  homeTitle: 120,
  homeDescription: 500,
  companyAddress: 300,
  seoTitle: 70,
  seoDescription: 160,
  bannersMax: 5,
  socialLinksMax: 10,
  bannerTitle: 120,
  network: 50,
  url: 2048,
  email: 254,
} as const;

const httpsUrl = z
  .string()
  .trim()
  .max(SETTINGS_LIMITS.url, `URL dài tối đa ${SETTINGS_LIMITS.url} ký tự.`)
  .refine((v) => {
    if (v === '') return true;
    try {
      return new URL(v).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'URL phải bắt đầu bằng https://.');

const text = (max: number) => z.string().trim().max(max, `Dài tối đa ${max} ký tự.`);

export const settingsSchema = z.object({
  logo: httpsUrl,
  favicon: httpsUrl,
  banners: z
    .array(z.object({ imageUrl: httpsUrl.refine((v) => v !== '', 'Nhập URL ảnh.'), title: text(SETTINGS_LIMITS.bannerTitle), linkUrl: httpsUrl }))
    .max(SETTINGS_LIMITS.bannersMax, `Tối đa ${SETTINGS_LIMITS.bannersMax} banner.`),
  homeTitle: text(SETTINGS_LIMITS.homeTitle),
  homeDescription: text(SETTINGS_LIMITS.homeDescription),
  hotline: z.string().refine((v) => v.trim() === '' || normalizePhone(v) !== undefined, 'Số hotline không hợp lệ.'),
  contactEmail: z
    .string()
    .trim()
    .max(SETTINGS_LIMITS.email, `Dài tối đa ${SETTINGS_LIMITS.email} ký tự.`)
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Email không hợp lệ.'),
  companyAddress: text(SETTINGS_LIMITS.companyAddress),
  socialLinks: z
    .array(z.object({ network: text(SETTINGS_LIMITS.network).refine((v) => v !== '', 'Nhập tên mạng.'), url: httpsUrl.refine((v) => v !== '', 'Nhập URL.') }))
    .max(SETTINGS_LIMITS.socialLinksMax, `Tối đa ${SETTINGS_LIMITS.socialLinksMax} liên kết.`),
  seoTitle: text(SETTINGS_LIMITS.seoTitle),
  seoDescription: text(SETTINGS_LIMITS.seoDescription),
});

export type SettingsFormValues = z.infer<typeof settingsSchema>;

export interface SiteSettingsResponse {
  values: Partial<Record<keyof SettingsFormValues, unknown>>;
  concurrencyStamp: string;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export function toFormValues(values: SiteSettingsResponse['values'] = {}): SettingsFormValues {
  const list = <T,>(v: unknown, map: (x: Record<string, unknown>) => T): T[] =>
    Array.isArray(v) ? v.map((x) => map((x ?? {}) as Record<string, unknown>)) : [];
  return {
    logo: str(values.logo), favicon: str(values.favicon),
    banners: list(values.banners, (b) => ({ imageUrl: str(b.imageUrl), title: str(b.title), linkUrl: str(b.linkUrl) })),
    homeTitle: str(values.homeTitle), homeDescription: str(values.homeDescription),
    hotline: str(values.hotline), contactEmail: str(values.contactEmail), companyAddress: str(values.companyAddress),
    socialLinks: list(values.socialLinks, (s) => ({ network: str(s.network), url: str(s.url) })),
    seoTitle: str(values.seoTitle), seoDescription: str(values.seoDescription),
  };
}

const nul = (v: string) => (v.trim() === '' ? null : v.trim());

/** Rỗng → null (chưa đặt). Gửi TOÀN BỘ khóa trong một request: server lưu hết hoặc không gì cả. */
export function toRequestValues(v: SettingsFormValues) {
  return {
    logo: nul(v.logo), favicon: nul(v.favicon),
    banners: v.banners.map((b) => ({ imageUrl: b.imageUrl.trim(), title: nul(b.title), linkUrl: nul(b.linkUrl) })),
    homeTitle: nul(v.homeTitle), homeDescription: nul(v.homeDescription),
    hotline: nul(v.hotline), contactEmail: nul(v.contactEmail), companyAddress: nul(v.companyAddress),
    socialLinks: v.socialLinks.map((s) => ({ network: s.network.trim(), url: s.url.trim() })),
    seoTitle: nul(v.seoTitle), seoDescription: nul(v.seoDescription),
  };
}