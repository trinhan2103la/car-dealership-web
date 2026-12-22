export type CatalogStatus = 'Draft' | 'Published' | 'Hidden' | 'Archived';
export type BrandStatus = 'Active' | 'Inactive';

export interface Brand {
  id: string;
  name: string;
  slug: string;
  status: BrandStatus;
  displayOrder: number;
  logoKey?: string | null;
  isDemo: boolean;
  /** Chỉ có ở danh sách. */
  carModelCount?: number | null;
  concurrencyStamp: string;
}

export interface CarModelSummary {
  id: string;
  brandId: string;
  name: string;
  slug: string;
  status: CatalogStatus;
  isFeatured: boolean;
  displayOrder: number;
  minPublishedPrice?: number | null;
  maxPublishedPrice?: number | null;
  publishedAt?: string | null;
  /** Chỉ có ở danh sách quản trị. */
  coverStorageKey?: string | null;
  variantCount?: number;
  updatedAt?: string;
  concurrencyStamp: string;
}

export interface ExtraSpec {
  group: string;
  name: string;
  value: string;
  unit?: string | null;
}

export interface CarVariant {
  id: string;
  carModelId: string;
  name: string;
  status: CatalogStatus;
  referencePrice?: number | null;
  contactForPrice: boolean;
  bodyType: string;
  fuel: string;
  transmission: string;
  seats: number;
  engine: string;
  power: string;
  extraSpecs: ExtraSpec[];
  concurrencyStamp: string;
}

export interface VehicleImage {
  id: string;
  carVariantId?: string | null;
  storageKey: string;
  alt: string;
  displayOrder: number;
  isCover: boolean;
}

export interface CarModel extends CarModelSummary {
  description?: string | null;
  variants: CarVariant[];
  images: VehicleImage[];
}

export interface PublishRule {
  code: string;
  passed: boolean;
  message?: string;
}

export interface PublishCheck {
  canPublish: boolean;
  rules: PublishRule[];
  invalidImageIds: string[];
}