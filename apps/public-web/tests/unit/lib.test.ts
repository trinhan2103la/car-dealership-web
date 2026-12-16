import { formatPhoneDisplay, telHref } from '@/lib/phone';
import { EMPTY_SETTINGS, parsePublicSettings } from '@/lib/public-settings';
import { isActivePath } from '@/lib/site';

describe('formatPhoneDisplay', () => {
  it('đổi Normalized_Phone sang dạng nội địa có khoảng trắng', () => {
    expect(formatPhoneDisplay('+84900000100')).toBe('0900 000 100');
  });

  it('trả nguyên văn chuỗi không đúng dạng', () => {
    expect(formatPhoneDisplay('1900 1234')).toBe('1900 1234');
  });

  it('telHref giữ số chuẩn hóa', () => {
    expect(telHref('+84900000100')).toBe('tel:+84900000100');
  });
});

describe('isActivePath', () => {
  it('trang chủ chỉ khớp đúng "/"', () => {
    expect(isActivePath('/', '/')).toBe(true);
    expect(isActivePath('/xe', '/')).toBe(false);
  });

  it('mục khác khớp cả trang con nhưng không khớp tiền tố trùng chữ', () => {
    expect(isActivePath('/xe/toyota/vios', '/xe')).toBe(true);
    expect(isActivePath('/xe-cu', '/xe')).toBe(false);
  });
});

describe('parsePublicSettings', () => {
  it('body không phải object thì trả EMPTY_SETTINGS', () => {
    expect(parsePublicSettings(null)).toEqual(EMPTY_SETTINGS);
    expect(parsePublicSettings([1, 2])).toEqual(EMPTY_SETTINGS);
  });

  it('chỉ nhận URL https, bỏ http, javascript: và chuỗi hỏng', () => {
    const result = parsePublicSettings({
      logo: 'http://cdn.example.com/logo.png',
      favicon: 'https://cdn.example.com/favicon.ico',
      socialLinks: [
        { network: 'facebook', url: 'https://facebook.com/demo' },
        { network: 'x', url: 'javascript:alert(1)' },
        { network: 'zalo', url: 'not a url' },
        { url: 'https://youtube.com/demo' },
      ],
      banners: [{ imageUrl: 'https://cdn.example.com/b.jpg', linkUrl: 'http://x.example.com' }, { title: 'thiếu ảnh' }],
    });
    expect(result.logo).toBeUndefined();
    expect(result.favicon).toBe('https://cdn.example.com/favicon.ico');
    expect(result.socialLinks).toEqual([{ network: 'facebook', url: 'https://facebook.com/demo' }]);
    expect(result.banners).toEqual([{ imageUrl: 'https://cdn.example.com/b.jpg', title: undefined, linkUrl: undefined }]);
  });

  it('cắt khoảng trắng, chuỗi rỗng coi như vắng, bỏ khóa lạ', () => {
    const result = parsePublicSettings({ hotline: ' +84900000100 ', companyAddress: '   ', contactEmail: 'a@b.c' });
    expect(result.hotline).toBe('+84900000100');
    expect(result.companyAddress).toBeUndefined();
    expect(result).not.toHaveProperty('contactEmail');
  });
});
