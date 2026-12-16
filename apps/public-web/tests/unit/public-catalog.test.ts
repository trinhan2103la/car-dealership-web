import { parsePublicBrands, parsePublicCars } from '@/lib/public-catalog';

describe('parsePublicBrands', () => {
  it('sắp A→Z theo tiếng Việt và bỏ mục thiếu id, tên hoặc slug hợp lệ', () => {
    const result = parsePublicBrands([
      { id: '2', name: 'Toyota', slug: 'toyota', logoKey: null, displayOrder: 2 },
      { id: '1', name: 'Honda', slug: 'honda', logoKey: 'brands/honda.png', displayOrder: 1 },
      { id: '3', name: 'Xấu', slug: '../etc' },
      { name: 'Thiếu id', slug: 'thieu-id' },
      'rác',
    ]);
    expect(result.map((b) => b.name)).toEqual(['Honda', 'Toyota']);
    expect(result[0]).toEqual({ id: '1', name: 'Honda', slug: 'honda', logoKey: 'brands/honda.png', displayOrder: 1 });
    expect(result[1].logoKey).toBeUndefined();
  });

  it('body không phải mảng thì trả mảng rỗng', () => {
    expect(parsePublicBrands(null)).toEqual([]);
    expect(parsePublicBrands({ items: [] })).toEqual([]);
  });
});

describe('parsePublicCars', () => {
  const car = {
    id: 'c1',
    brandName: 'Toyota',
    brandSlug: 'toyota',
    name: 'Vios',
    slug: 'vios',
    minPrice: 458000000,
    maxPrice: null,
    coverStorageKey: 'cars/vios.jpg',
    coverAlt: 'Toyota Vios',
    isFeatured: true,
    bodyTypes: ['Sedan'],
    fuels: ['Xăng', ''],
    transmissions: null,
    seats: [5, 'x'],
  };

  it('đọc đủ trường, bỏ giá trị sai kiểu, giá thiếu thì undefined', () => {
    expect(parsePublicCars([car])).toEqual([
      {
        id: 'c1',
        brandName: 'Toyota',
        brandSlug: 'toyota',
        name: 'Vios',
        slug: 'vios',
        minPrice: 458000000,
        maxPrice: undefined,
        coverStorageKey: 'cars/vios.jpg',
        coverAlt: 'Toyota Vios',
        isFeatured: true,
        bodyTypes: ['Sedan'],
        fuels: ['Xăng'],
        transmissions: [],
        seats: [5],
      },
    ]);
  });

  it('bỏ xe thiếu thương hiệu hoặc slug không hợp lệ; giữ thứ tự của Core', () => {
    const result = parsePublicCars([
      { ...car, id: 'a', slug: 'b-car' },
      { ...car, id: 'x', brandSlug: 'Toyota Co' },
      { ...car, id: 'y', brandName: null },
      { ...car, id: 'z', slug: 'a-car' },
    ]);
    expect(result.map((c) => c.id)).toEqual(['a', 'z']);
  });

  it('body không phải mảng thì trả mảng rỗng', () => {
    expect(parsePublicCars(undefined)).toEqual([]);
  });
});
