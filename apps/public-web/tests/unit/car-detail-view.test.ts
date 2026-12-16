import { coverOf, imageAlt, summarizeKeySpecs, truncateText, variantKeySpecs } from '@/lib/car-detail-view';
import type { PublicVariant } from '@/lib/public-catalog';

const variant = (over: Partial<PublicVariant>): PublicVariant => ({
  id: '1',
  name: 'V',
  contactForPrice: false,
  extraSpecGroups: [],
  ...over,
});

describe('imageAlt', () => {
  it('alt rỗng → Brand + model; alt thiếu tên → thêm tiền tố; alt đã đủ tên → giữ nguyên', () => {
    expect(imageAlt('Toyota', 'Vios', undefined)).toBe('Toyota Vios');
    expect(imageAlt('Toyota', 'Vios', 'Nội thất')).toBe('Toyota Vios — Nội thất');
    expect(imageAlt('Toyota', 'Vios', 'Toyota Vios màu đỏ')).toBe('Toyota Vios màu đỏ');
  });
});

describe('summarizeKeySpecs / variantKeySpecs', () => {
  const variants = [
    variant({ id: 'a', bodyType: 'Sedan', fuel: 'Xăng', transmission: 'Số sàn', seats: 5, engine: '1.5L' }),
    variant({ id: 'b', bodyType: 'Sedan', fuel: 'Xăng', transmission: 'Số tự động', seats: 5, engine: '1.5L', power: '106 hp' }),
  ];

  it('gộp giá trị trùng, nối giá trị khác nhau bằng " / ", bỏ dòng thiếu', () => {
    const rows = Object.fromEntries(summarizeKeySpecs(variants).map((r) => [r.label, r.value]));
    expect(rows['Kiểu thân xe']).toBe('Sedan');
    expect(rows['Hộp số']).toBe('Số sàn / Số tự động');
    expect(rows['Số chỗ']).toBe('5 chỗ');
    expect(rows['Công suất']).toBe('106 hp');
    expect(summarizeKeySpecs([variant({})])).toEqual([]);
  });

  it('thông số chính của một phiên bản theo thứ tự cố định', () => {
    expect(variantKeySpecs(variants[0]).map((r) => r.label)).toEqual(['Kiểu thân xe', 'Nhiên liệu', 'Hộp số', 'Số chỗ', 'Động cơ']);
  });
});

describe('truncateText', () => {
  it('≤ 160 ký tự thì giữ nguyên; dài hơn thì cắt ở ranh giới từ và thêm …', () => {
    expect(truncateText('Ngắn gọn')).toBe('Ngắn gọn');
    const long = 'từ '.repeat(100);
    const out = truncateText(long, 160);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('…')).toBe(true);
  });
});

describe('coverOf', () => {
  it('ưu tiên ảnh cover, không có thì ảnh đầu tiên', () => {
    const a = { storageKey: 'a', isCover: false };
    const b = { storageKey: 'b', isCover: true };
    expect(coverOf([a, b])).toBe(b);
    expect(coverOf([a])).toBe(a);
    expect(coverOf([])).toBeUndefined();
  });
});