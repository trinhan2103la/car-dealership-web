'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { trackPageView } from '@/lib/analytics/events';

/**
 * Gửi đúng một `page_view` mỗi lần route hiển thị (Req 18.1, 18.4); chỉ phụ thuộc `usePathname()` nên đổi query không tính.
 * `ref` giữ pathname đã gửi để StrictMode (dev) không gửi đôi.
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