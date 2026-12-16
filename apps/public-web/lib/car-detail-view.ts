import type { PublicImage, PublicVariant } from '@/lib/public-catalog';

/** Alt của ảnh luôn chứa Brand + tên mẫu xe (Req 6.7); alt do admin nhập đã có đủ hai tên thì giữ nguyên. */
export function imageAlt(brandName: string, modelName: string, alt: string | undefined): string {
  const base = `${brandName} ${modelName}`;
  if (!alt) {
    return base;
  }
  const lower = alt.toLowerCase();
  return lower.includes(brandName.toLowerCase()) && lower.includes(modelName.toLowerCase()) ? alt : `${base} — ${alt}`;
}

const unique = (values: (string | undefined)[]): string[] => [...new Set(values.filter((v): v is string => Boolean(v)))];

export interface KeySpecSummary {
  label: string;
  value: string;
}

/** Key_Spec tổng hợp của mẫu xe từ các phiên bản Published: giá trị khác nhau nối bằng " / ". Thiếu thì bỏ dòng. */
export function summarizeKeySpecs(variants: readonly PublicVariant[]): KeySpecSummary[] {
  const seats = [...new Set(variants.map((v) => v.seats).filter((n): n is number => n !== undefined))].sort((a, b) => a - b);
  const rows: KeySpecSummary[] = [
    { label: 'Kiểu thân xe', value: unique(variants.map((v) => v.bodyType)).join(' / ') },
    { label: 'Nhiên liệu', value: unique(variants.map((v) => v.fuel)).join(' / ') },
    { label: 'Hộp số', value: unique(variants.map((v) => v.transmission)).join(' / ') },
    { label: 'Số chỗ', value: seats.length === 0 ? '' : `${seats.join(' / ')} chỗ` },
    { label: 'Động cơ', value: unique(variants.map((v) => v.engine)).join(' / ') },
    { label: 'Công suất', value: unique(variants.map((v) => v.power)).join(' / ') },
  ];
  return rows.filter((r) => r.value !== '');
}

/** Thông số chính của MỘT phiên bản, theo thứ tự cố định; thiếu thì bỏ dòng. */
export function variantKeySpecs(variant: PublicVariant): KeySpecSummary[] {
  const rows: KeySpecSummary[] = [
    { label: 'Kiểu thân xe', value: variant.bodyType ?? '' },
    { label: 'Nhiên liệu', value: variant.fuel ?? '' },
    { label: 'Hộp số', value: variant.transmission ?? '' },
    { label: 'Số chỗ', value: variant.seats === undefined ? '' : `${variant.seats} chỗ` },
    { label: 'Động cơ', value: variant.engine ?? '' },
    { label: 'Công suất', value: variant.power ?? '' },
  ];
  return rows.filter((r) => r.value !== '');
}

/** Cắt mô tả meta ≤ `max` ký tự tại ranh giới từ, thêm `…` khi bị cắt (Req 3.10). */
export function truncateText(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) {
    return clean;
  }
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/** Ảnh cover (đã đứng đầu sau parse), hoặc ảnh đầu tiên nếu không đánh dấu cover. */
export function coverOf(images: readonly PublicImage[]): PublicImage | undefined {
  return images.find((i) => i.isCover) ?? images[0];
}