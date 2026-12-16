/**
 * Dữ liệu catalog công khai như BFF `/api/public/home-cars` và `/api/public/brands` trả về (DTO của Core_API).
 * Hàm parse thuần (không fetch) để dùng chung cho server và test; dữ liệu ngoài là `unknown`, bỏ mọi thứ sai kiểu.
 */
export interface PublicBrand {
  id: string;
  name: string;
  slug: string;
  logoKey?: string;
  displayOrder: number;
}

export interface PublicCar {
  id: string;
  brandName: string;
  brandSlug: string;
  name: string;
  slug: string;
  /** VND, số nguyên. `undefined` khi chưa có phiên bản có giá: giao diện hiện "Liên hệ". */
  minPrice?: number;
  maxPrice?: number;
  /** Khóa lưu trữ ảnh bìa; ghép thành URL ảnh ở lớp hiển thị. */
  coverStorageKey?: string;
  coverAlt?: string;
  isFeatured: boolean;
  bodyTypes: string[];
  fuels: string[];
  transmissions: string[];
  seats: number[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

/** Slug đi vào `href`: chỉ nhận chữ thường, số, gạch nối (chặn `../`, `//`, khoảng trắng). */
const slug = (value: unknown): string | undefined => {
  const candidate = text(value);
  return candidate && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(candidate) ? candidate : undefined;
};

const price = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.flatMap((v) => (text(v) ? [text(v) as string] : [])) : [];

const numbers = (value: unknown): number[] =>
  Array.isArray(value) ? value.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)) : [];

/** Bỏ thương hiệu thiếu id, tên hoặc slug hợp lệ. Sắp A→Z theo tên (tiếng Việt). Không bao giờ ném lỗi. */
export function parsePublicBrands(body: unknown): PublicBrand[] {
  if (!Array.isArray(body)) {
    return [];
  }
  return body
    .filter(isRecord)
    .flatMap((item): PublicBrand[] => {
      const id = text(item.id);
      const name = text(item.name);
      const brandSlug = slug(item.slug);
      if (!id || !name || !brandSlug) {
        return [];
      }
      return [
        {
          id,
          name,
          slug: brandSlug,
          logoKey: text(item.logoKey),
          displayOrder: typeof item.displayOrder === 'number' ? item.displayOrder : 0,
        },
      ];
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

/** Bỏ xe thiếu id, tên, slug hợp lệ hoặc thương hiệu (không đủ để tạo link chi tiết). Giữ nguyên thứ tự của Core. */
export function parsePublicCars(body: unknown): PublicCar[] {
  if (!Array.isArray(body)) {
    return [];
  }
  return body.filter(isRecord).flatMap((item): PublicCar[] => {
    const id = text(item.id);
    const name = text(item.name);
    const carSlug = slug(item.slug);
    const brandName = text(item.brandName);
    const brandSlug = slug(item.brandSlug);
    if (!id || !name || !carSlug || !brandName || !brandSlug) {
      return [];
    }
    return [
      {
        id,
        brandName,
        brandSlug,
        name,
        slug: carSlug,
        minPrice: price(item.minPrice),
        maxPrice: price(item.maxPrice),
        coverStorageKey: text(item.coverStorageKey),
        coverAlt: text(item.coverAlt),
        isFeatured: item.isFeatured === true,
        bodyTypes: strings(item.bodyTypes),
        fuels: strings(item.fuels),
        transmissions: strings(item.transmissions),
        seats: numbers(item.seats),
      },
    ];
  });
}
