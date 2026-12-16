import { parsePublicShowrooms } from '@/lib/public-showrooms';

describe('parsePublicShowrooms', () => {
  it('đọc showroom đầy đủ và giờ mở cửa', () => {
    const result = parsePublicShowrooms([
      {
        id: 'a1',
        name: ' Showroom Q1 ',
        address: '1 Lê Lợi',
        province: 'TP.HCM',
        phone: '+84900000100',
        email: null,
        openingHours: [
          { day: 'Mon', closed: false, open: '08:00', close: '18:00' },
          { day: 'Sun', closed: true, open: null, close: null },
        ],
      },
    ]);
    expect(result).toEqual([
      {
        id: 'a1',
        name: 'Showroom Q1',
        address: '1 Lê Lợi',
        province: 'TP.HCM',
        phone: '+84900000100',
        email: undefined,
        openingHours: [
          { day: 'Mon', closed: false, open: '08:00', close: '18:00' },
          { day: 'Sun', closed: true, open: undefined, close: undefined },
        ],
      },
    ]);
  });

  it('bỏ showroom thiếu id, tên hoặc địa chỉ', () => {
    expect(
      parsePublicShowrooms([{ name: 'x', address: 'y' }, { id: '1', address: 'y' }, { id: '1', name: 'x' }, 'rác', null]),
    ).toEqual([]);
  });

  it('body không phải mảng thì trả mảng rỗng', () => {
    expect(parsePublicShowrooms(null)).toEqual([]);
    expect(parsePublicShowrooms({ items: [] })).toEqual([]);
  });
});
