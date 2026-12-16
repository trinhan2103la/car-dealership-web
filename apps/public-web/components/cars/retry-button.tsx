'use client';

import { useRouter } from 'next/navigation';
import { RotateCw } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';

/** Tải lại dữ liệu của trang hiện tại (giữ nguyên query string). */
export function RetryButton({ label = 'Thử lại' }: { label?: string }) {
  const router = useRouter();
  return (
    <Button onClick={() => router.refresh()}>
      <RotateCw aria-hidden="true" />
      {label}
    </Button>
  );
}