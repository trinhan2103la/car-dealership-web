import {
  DEFAULT_FILTERS,
  activeFilterCount,
  carListHref,
  parseFilters,
  serializeFilters,
  toBffQuery,
  withChange,
} from '@/lib/filters-url';

describe('parseFilters', () => {
  it('URL rỗng → mặc định', () => {
    expect(parseFilters({})).toEqual(DEFAULT_FILTERS);
    expect(parseFilters(new URLSearchParams())).toEqual(DEFAULT_FILTERS);
  });

  it('tham số không hợp lệ bị bỏ về mặc định', () => {
    const state = parseFilters({ page: 'abc', sort: 'xyz', size: '99', min: '-5', max: '1e9', seats: ['x', '5'] });
    expect(state).toMatchObject({ page: 1, sort: 'newest', pageSize: 12, priceMin: undefined, priceMax: undefined, seats: [5] });
  });

  it('page = 0 hoặc số thực không hợp lệ → trang 1', () => {
    expect(parseFilters({ page: '0' }).page).toBe(1);
    expect(parseFilters({ page: '1.5' }).page).toBe(1);
    expect(parseFilters({ page: '3' }).page).toBe(3);
  });

  it('mảng được sắp xếp, bỏ trùng, bỏ giá trị rỗng', () => {
    const state = parseFilters({ brand: ['toyota', 'honda', 'toyota', ' '], seats: ['7', '5', '5'] });
    expect(state.brand).toEqual(['honda', 'toyota']);
    expect(state.seats).toEqual([5, 7]);
  });

  it('từ khóa được trim và cắt tối đa 100 ký tự', () => {
    expect(parseFilters({ q: '  vios ' }).q).toBe('vios');
    expect(parseFilters({ q: 'a'.repeat(150) }).q).toHaveLength(100);
  });

  it('nhận cả URLSearchParams lẫn giá trị đơn thay cho mảng', () => {
    expect(parseFilters(new URLSearchParams('brand=honda&brand=toyota&sort=price_desc')).sort).toBe('price_desc');
    expect(parseFilters({ fuel: 'Xăng' }).fuel).toEqual(['Xăng']);
  });
});

describe('serializeFilters', () => {
  it('trạng thái mặc định → chuỗi rỗng và href /xe', () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toBe('');
    expect(carListHref(DEFAULT_FILTERS)).toBe('/xe');
  });

  it('thứ tự khóa ổn định bất kể thứ tự đầu vào', () => {
    const a = parseFilters(new URLSearchParams('sort=price_asc&brand=honda&q=city&page=2'));
    const b = parseFilters(new URLSearchParams('page=2&q=city&brand=honda&sort=price_asc'));
    expect(serializeFilters(a)).toBe(serializeFilters(b));
    expect(serializeFilters(a)).toBe('q=city&brand=honda&sort=price_asc&page=2');
  });

  it('round trip: parse(serialize(s)) = s', () => {
    const state = parseFilters({
      q: 'vios',
      brand: ['toyota', 'honda'],
      body: 'SUV',
      fuel: ['Xăng', 'Hybrid'],
      gear: 'Số sàn',
      seats: ['7', '5'],
      min: '500000000',
      max: '1000000000',
      sort: 'name_asc',
      size: '24',
      page: '3',
    });
    expect(parseFilters(new URLSearchParams(serializeFilters(state)))).toEqual(state);
  });
});

describe('withChange', () => {
  const base = parseFilters({ q: 'vios', page: '4' });

  it('đổi từ khóa, bộ lọc hoặc sắp xếp thì về trang 1', () => {
    expect(withChange(base, { q: 'city' }).page).toBe(1);
    expect(withChange(base, { brand: ['honda'] }).page).toBe(1);
    expect(withChange(base, { sort: 'price_asc' }).page).toBe(1);
  });

  it('chỉ đổi trang khi patch tự đặt page', () => {
    expect(withChange(base, { page: 5 }).page).toBe(5);
  });
});

describe('toBffQuery / activeFilterCount', () => {
  it('đổi tên khóa sang tham số BFF và luôn kèm sort, page, pageSize', () => {
    const state = parseFilters({ body: 'SUV', gear: 'Số sàn', min: '1', max: '2', seats: '5' });
    const params = new URLSearchParams(toBffQuery(state));
    expect(params.getAll('bodyType')).toEqual(['SUV']);
    expect(params.getAll('transmission')).toEqual(['Số sàn']);
    expect(params.get('minPrice')).toBe('1');
    expect(params.get('maxPrice')).toBe('2');
    expect(params.get('sort')).toBe('newest');
    expect(params.get('page')).toBe('1');
    expect(params.get('pageSize')).toBe('12');
  });

  it('đếm tiêu chí, không tính sắp xếp và trang', () => {
    expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0);
    expect(activeFilterCount(parseFilters({ q: 'a', brand: ['x', 'y'], min: '1', sort: 'price_asc', page: '2' }))).toBe(4);
  });
});