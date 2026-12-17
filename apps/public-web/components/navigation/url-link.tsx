'use client';

import type { AnchorHTMLAttributes, MouseEvent } from 'react';

export type UrlMode = 'push' | 'replace';

/** Đổi URL bằng History API: Next đồng bộ `useSearchParams`/`usePathname` mà không gọi server render lại trang. */
export function navigateUrl(href: string, mode: UrlMode = 'push'): void {
  if (mode === 'replace') {
    window.history.replaceState(null, '', href);
  } else {
    window.history.pushState(null, '', href);
  }
}

/** Click thường bằng chuột trái, không phím bổ trợ, không mở tab mới: mới chặn để đổi URL tại chỗ. */
function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    (!event.currentTarget.target || event.currentTarget.target === '_self')
  );
}

interface UrlLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  /** `push` (mặc định) thêm một mục lịch sử, `replace` thay mục hiện tại. */
  mode?: UrlMode;
  /** Cuộn lên đầu trang sau khi đổi URL (ví dụ chuyển trang kết quả). */
  scrollToTop?: boolean;
}

/**
 * Link chỉ đổi query string của trang hiện tại (lọc, phân trang). Vẫn là `<a href>` thật: không có JS, mở tab mới hay
 * bot đều đi theo URL bình thường và nhận HTML render ở server. Có JS thì chỉ đổi URL, dữ liệu do client tự lấy.
 */
export function UrlLink({ href, mode = 'push', scrollToTop = false, onClick, ...rest }: UrlLinkProps) {
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (!isPlainClick(event)) {
          return;
        }
        event.preventDefault();
        navigateUrl(href, mode);
        if (scrollToTop) {
          window.scrollTo({ top: 0 });
        }
      }}
      {...rest}
    />
  );
}