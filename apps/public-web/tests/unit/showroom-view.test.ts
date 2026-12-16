import type { PublicShowroom } from '@/lib/public-showrooms';
import { directionsUrl, filterByProvince, formatHours, isOpenNow, provincesOf, vietnamNow } from '@/lib/showroom-view';

const showroom = (over: Partial<PublicShowroom>): PublicShowroom => ({
  id: '1',
  name: 'A',
  address: 'x',
  openingHours: [],
  ...over,
});

// 2026-01-05 là thứ Hai. 03:00Z = 10:00 giờ Việt Nam; 12:00Z = 19:00; 18:00Z = 01:00 thứ Ba.
const MON_10H = new Date('2026-01-05T03:00:00Z');
const MON_19H = new Date('2026-01-05T12:00:00Z');
const TUE_01H = new Date('2026-01-05T18:00:00Z');

describe('provincesOf / filterByProvince', () => {
  const list = [
    showroom({ id: '1', province: 'TP.HCM' }),
    showroom({ id: '2', province: 'Hà Nội' }),
    showroom({ id: '3', province: 'TP.HCM' }),
    showroom({ id: '4' }),
  ];

  it('liệt kê tỉnh duy nhất, A→Z, bỏ showroom không có tỉnh', () => {
    expect(provincesOf(list)).toEqual(['Hà Nội', 'TP.HCM']);
  });

  it('lọc đúng tỉnh; không chọn thì trả tất cả; tỉnh lạ thì rỗng', () => {
    expect(filterByProvince(list, 'TP.HCM').map((s) => s.id)).toEqual(['1', '3']);
    expect(filterByProvince(list, undefined)).toHaveLength(4);
    expect(filterByProvince(list, 'Đà Nẵng')).toEqual([]);
  });
});

describe('giờ mở cửa theo UTC+7', () => {
  it('vietnamNow đổi đúng ngày và giờ qua nửa đêm UTC', () => {
    expect(vietnamNow(MON_10H)).toEqual({ day: 'monday', time: '10:00' });
    expect(vietnamNow(TUE_01H)).toEqual({ day: 'tuesday', time: '01:00' });
  });

  const hours = [
    { day: 'monday', closed: false, open: '08:00', close: '18:00' },
    { day: 'tuesday', closed: true },
  ];

  it('mở trong giờ, đóng ngoài giờ, đóng cả ngày', () => {
    expect(isOpenNow(hours, MON_10H)).toBe(true);
    expect(isOpenNow(hours, MON_19H)).toBe(false);
    expect(isOpenNow(hours, TUE_01H)).toBe(false);
  });

  it('chưa khai báo ngày hôm nay thì không đoán', () => {
    expect(isOpenNow([], MON_10H)).toBeUndefined();
  });

  it('formatHours', () => {
    expect(formatHours(hours[0])).toBe('08:00 – 18:00');
    expect(formatHours(hours[1])).toBe('Đóng cửa');
    expect(formatHours(undefined)).toBe('Đóng cửa');
  });
});

describe('directionsUrl', () => {
  it('chỉ có khi đủ cả hai tọa độ', () => {
    expect(directionsUrl(showroom({ latitude: 10.77, longitude: 106.7 }))).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=10.77,106.7',
    );
    expect(directionsUrl(showroom({ latitude: 10.77 }))).toBeUndefined();
    expect(directionsUrl(showroom({}))).toBeUndefined();
  });
});
