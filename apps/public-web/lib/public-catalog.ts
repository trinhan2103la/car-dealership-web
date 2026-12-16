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

/** Kết quả danh sách xe có phân trang (Req 2.5–2.6). */
export interface PublicCarList {
  items: PublicCar[];
  totalItems: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

const count = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : fallback;

/** Không phải đối tượng thì `null` (caller coi như lỗi), khác với danh sách rỗng hợp lệ. */
export function parsePublicCarList(body: unknown): PublicCarList | null {
  if (!isRecord(body)) {
    return null;
  }
  const items = parsePublicCars(body.items);
  return {
    items,
    totalItems: count(body.totalItems, items.length),
    totalPages: count(body.totalPages, items.length > 0 ? 1 : 0),
    page: Math.max(1, count(body.page, 1)),
    pageSize: Math.max(1, count(body.pageSize, 12)),
  };
}

export interface ExtraSpec {
  name: string;
  value: string;
  unit?: string;
}

export interface ExtraSpecGroup {
  group: string;
  items: ExtraSpec[];
}

export interface PublicVariant {
  id: string;
  name: string;
  referencePrice?: number;
  /** Cờ "giá liên hệ": hiển thị `Liên hệ`, không bao giờ hiện số tiền (Req 3.6). */
  contactForPrice: boolean;
  bodyType?: string;
  fuel?: string;
  transmission?: string;
  seats?: number;
  engine?: string;
  power?: string;
  extraSpecGroups: ExtraSpecGroup[];
}

export interface PublicImage {
  storageKey: string;
  alt?: string;
  isCover: boolean;
}

export interface PublicCarDetail {
  id: string;
  brandName: string;
  brandSlug: string;
  name: string;
  slug: string;
  description?: string;
  minPrice?: number;
  maxPrice?: number;
  images: PublicImage[];
  variants: PublicVariant[];
}

/** Nhóm không còn mục nào có giá trị thì bỏ hẳn (Req 3.4). */
function parseExtraGroups(value: unknown): ExtraSpecGroup[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isRecord).flatMap((g): ExtraSpecGroup[] => {
    const group = text(g.group);
    const items = Array.isArray(g.items)
      ? g.items.filter(isRecord).flatMap((i): ExtraSpec[] => {
          const name = text(i.name);
          const itemValue = text(i.value);
          return name && itemValue ? [{ name, value: itemValue, unit: text(i.unit) }] : [];
        })
      : [];
    return group && items.length > 0 ? [{ group, items }] : [];
  });
}

function parseVariants(value: unknown): PublicVariant[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(isRecord).flatMap((v): PublicVariant[] => {
    const id = text(v.id);
    const name = text(v.name);
    if (!id || !name) {
      return [];
    }
    return [
      {
        id,
        name,
        referencePrice: price(v.referencePrice),
        contactForPrice: v.contactForPrice === true,
        bodyType: text(v.bodyType),
        fuel: text(v.fuel),
        transmission: text(v.transmission),
        seats: typeof v.seats === 'number' && v.seats > 0 ? v.seats : undefined,
        engine: text(v.engine),
        power: text(v.power),
        extraSpecGroups: parseExtraGroups(v.extraSpecGroups),
      },
    ];
  });
}

/** Ảnh cover luôn đứng đầu, còn lại giữ thứ tự của Core (Req 3.2). Khóa lạ bị bỏ. */
function parseImages(value: unknown): PublicImage[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const images = value.filter(isRecord).flatMap((i): PublicImage[] => {
    const key = text(i.storageKey);
    return key && /^[A-Za-z0-9]+$/.test(key) ? [{ storageKey: key, alt: text(i.alt), isCover: i.isCover === true }] : [];
  });
  return [...images.filter((i) => i.isCover), ...images.filter((i) => !i.isCover)];
}

export function parsePublicCarDetail(body: unknown): PublicCarDetail | null {
  if (!isRecord(body)) {
    return null;
  }
  const id = text(body.id);
  const name = text(body.name);
  const carSlug = slug(body.slug);
  const brandName = text(body.brandName);
  const brandSlug = slug(body.brandSlug);
  if (!id || !name || !carSlug || !brandName || !brandSlug) {
    return null;
  }
  return {
    id,
    brandName,
    brandSlug,
    name,
    slug: carSlug,
    description: text(body.description),
    minPrice: price(body.minPrice),
    maxPrice: price(body.maxPrice),
    images: parseImages(body.images),
    variants: parseVariants(body.variants),
  };
}

export type CarLookup = { kind: 'found'; car: PublicCarDetail } | { kind: 'redirect'; path: string };

const CAR_PATH = /^\/xe\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** BFF `/api/public/cars/:brand/:model`: `{ carModel }` hoặc `{ redirect }`. Đường chuyển hướng chỉ nhận dạng `/xe/a/b` nội bộ. */
export function parseCarLookup(body: unknown): CarLookup | null {
  if (!isRecord(body)) {
    return null;
  }
  const redirect = text(body.redirect);
  if (redirect) {
    return CAR_PATH.test(redirect) ? { kind: 'redirect', path: redirect } : null;
  }
  const car = parsePublicCarDetail(body.carModel);
  return car ? { kind: 'found', car } : null;
}

export interface SitemapEntry {
  path: string;
  lastModified?: Date;
}

export function parseSitemap(body: unknown): SitemapEntry[] {
  if (!Array.isArray(body)) {
    return [];
  }
  return body.filter(isRecord).flatMap((e): SitemapEntry[] => {
    const path = text(e.path);
    if (!path || !CAR_PATH.test(path)) {
      return [];
    }
    const date = typeof e.lastModified === 'string' ? new Date(e.lastModified) : undefined;
    return [{ path, lastModified: date && !Number.isNaN(date.getTime()) ? date : undefined }];
  });
}