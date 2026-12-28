import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { COOKIE_NOTICE_STORAGE_KEY, CookieNotice } from '@/components/CookieNotice';

describe('CookieNotice (Req 18.10)', () => {
  beforeEach(() => window.localStorage.clear());

  it('lần đầu hiện thông báo có liên kết chính sách quyền riêng tư', () => {
    render(<CookieNotice />);
    expect(screen.getByRole('region', { name: 'Thông báo cookie đo lường' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Chính sách quyền riêng tư' })).toHaveAttribute('href', '/chinh-sach-quyen-rieng-tu');
  });

  it('nút đóng có nhãn, focus được bằng bàn phím; đóng thì lưu localStorage và không hiện lại sau khi tải lại', () => {
    const { unmount } = render(<CookieNotice />);
    const close = screen.getByRole('button', { name: 'Đã hiểu' });
    close.focus();
    expect(document.activeElement).toBe(close);
    expect(close).not.toHaveAttribute('tabindex', '-1');

    fireEvent.click(close);
    expect(screen.queryByRole('region', { name: 'Thông báo cookie đo lường' })).toBeNull();
    expect(window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY)).toBe('1');

    unmount();
    render(<CookieNotice />); // mô phỏng tải lại trang
    expect(screen.queryByRole('region', { name: 'Thông báo cookie đo lường' })).toBeNull();
  });
});
