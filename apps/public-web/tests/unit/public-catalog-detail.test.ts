import { parseCarLookup, parsePublicCarDetail, parsePublicCarList, parseSitemap } from '@/lib/public-catalog';

const detail = {
  id: 'c1',
  brandName: 'Toyota',
  brandSlug: 'toyota',
  name: 'Vios',
  slug: 'vios',
  description: 'Sedan hạng B',
  minPrice: 458000000,
  maxPrice: 545000000,
  images: [
    { storageKey: 'bbb', alt: 'Hông xe', isCover: false },
    { storageKey: 'aaa', alt: 'Đầu xe', isCover: true },
    { storageKey: '../x', alt: 'rác', isCover: false },
  ],
  variants: [
    {
      id: 'v1',
      name: '1.5G',
      referencePrice: 545000000,
      contactForPrice: false,
      seats: 5,
      extraSpecGroups: [
        { group: 'An toàn', items: [{ name: 'Túi khí', value: '7' }, { name: 'Rỗng', value: ' ' }] },
        { group: 'Nhóm rỗng', items: [] },
        { group: 'Toàn mục rỗng', items: [{ name: 'x', value: null }] },
      ],
    },
    { id: 'v2', name: 'Sport', contactForPrice: true, referencePrice: 700000000 },
    { name: 'Thiếu id' },
  ],
};

describe('parsePublicCarDetail', () => {
  it('ảnh cover đứng đầu, bỏ khóa ảnh lạ; nhóm Extra_Spec rỗng bị loại; phiên bản thiếu id bị bỏ', () => {
    const car = parsePublicCarDetail(detail)!;
    expect(car.images.map((i) => i.storageKey)).toEqual(['aaa', 'bbb']);
    expect(car.variants.map((v) => v.name)).toEqual(['1.5G', 'Sport']);
    expect(car.variants[0].extraSpecGroups).toEqual([{ group: 'An toàn', items: [{ name: 'Túi khí', value: '7', unit: undefined }] }]);
    expect(car.variants[1].contactForPrice).toBe(true);
  });

  it('thiếu trường định danh hoặc slug sai thì null', () => {
    expect(parsePublicCarDetail({ ...detail, slug: 'Sai Slug' })).toBeNull();
    expect(parsePublicCarDetail(null)).toBeNull();
  });
});

describe('parseCarLookup', () => {
  it('nhận { carModel } và { redirect } nội bộ; từ chối redirect ra ngoài', () => {
    expect(parseCarLookup({ carModel: detail })?.kind).toBe('found');
    expect(parseCarLookup({ redirect: '/xe/toyota/vios-moi' })).toEqual({ kind: 'redirect', path: '/xe/toyota/vios-moi' });
    expect(parseCarLookup({ redirect: 'https://evil.example/xe/a/b' })).toBeNull();
    expect(parseCarLookup({ redirect: '//evil.example' })).toBeNull();
    expect(parseCarLookup({})).toBeNull();
  });
});

describe('parsePublicCarList', () => {
  it('đọc tổng số mục, tổng số trang; danh sách rỗng hợp lệ vẫn là danh sách', () => {
    const list = parsePublicCarList({ items: [], totalItems: 30, totalPages: 3, page: 4, pageSize: 12 });
    expect(list).toEqual({ items: [], totalItems: 30, totalPages: 3, page: 4, pageSize: 12 });
    expect(parsePublicCarList('rác')).toBeNull();
  });
});

describe('parseSitemap', () => {
  it('chỉ nhận đường dẫn xe hợp lệ, ngày sai thì bỏ ngày', () => {
    const entries = parseSitemap([
      { path: '/xe/toyota/vios', lastModified: '2026-12-01T00:00:00Z' },
      { path: '/xe/toyota/vios-2', lastModified: 'không phải ngày' },
      { path: '/admin' },
      { path: '/xe/a' },
    ]);
    expect(entries.map((e) => e.path)).toEqual(['/xe/toyota/vios', '/xe/toyota/vios-2']);
    expect(entries[0].lastModified).toBeInstanceOf(Date);
    expect(entries[1].lastModified).toBeUndefined();
  });
});