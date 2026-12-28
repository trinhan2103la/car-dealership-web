'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { trackPageView } from '@/lib/analytics/events';

/**
 * Gửi đúng một `page_view` mỗi lần route hiển thị (tải đầy đủ hoặc điều hướng client), không gửi khi chỉ render lại
 * (Req 18.1, 18.4). Chỉ phụ thuộc `usePathname()` (không dùng `useSearchParams`) nên đổi query không tính là điều hướng.
 * `ref` ghi pathname đã gửi để effect chạy hai lần ở StrictMode (dev) không gửi đôi.
 */
export function Tracker() {
  const pathname = usePathname();
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    if (lastSent.current === pathname) {
      return;
    }
    lastSent.current = pathname;
    trackPageView(pathname);
  }, [pathname]);

  return null;
}