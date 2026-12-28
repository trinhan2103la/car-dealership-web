'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { trackCarDetailView } from '@/lib/analytics/events';

/** Gửi thêm đúng một `car_detail_view` kèm ID CarModel khi trang chi tiết hiển thị (Req 18.2); render lại thì không gửi. */
export function CarDetailTracker({ carModelId }: { carModelId: string }) {
  const pathname = usePathname();
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    const key = `${pathname}|${carModelId}`;
    if (lastSent.current === key) {
      return;
    }
    lastSent.current = key;
    trackCarDetailView(pathname, carModelId);
  }, [pathname, carModelId]);

  return null;
}