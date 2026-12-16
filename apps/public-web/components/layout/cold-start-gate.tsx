'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';

/** Sau bao lâu thì coi dịch vụ là không khả dụng (Req 24.11). BFF/Core trên free tier có thể ngủ tới ~60 s. */
export const COLD_START_LIMIT_MS = 60_000;

/**
 * Nội dung của `loading.tsx`: báo đang tải (có thể chậm do dịch vụ vừa thức dậy). Quá {@link COLD_START_LIMIT_MS} thì
 * hiện "Dịch vụ tạm thời không khả dụng" kèm "Thử lại" (Req 24.12).
 */
export function ColdStartGate({ limitMs = COLD_START_LIMIT_MS }: { limitMs?: number }) {
  const router = useRouter();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setExpired(true), limitMs);
    return () => clearTimeout(timer);
  }, [limitMs]);

  if (expired) {
    return (
      <section role="alert" className="mx-auto flex min-h-[50dvh] max-w-xl flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle aria-hidden="true" className="size-7" />
        </span>
        <h1 className="text-xl font-bold">Dịch vụ tạm thời không khả dụng</h1>
        <p className="text-muted-foreground">Máy chủ chưa phản hồi. Vui lòng thử lại sau ít phút.</p>
        <Button onClick={() => router.refresh()}>Thử lại</Button>
      </section>
    );
  }
  return (
    <section
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[50dvh] max-w-xl flex-col items-center justify-center gap-3 px-4 py-16 text-center"
    >
      <Loader2 aria-hidden="true" className="size-8 animate-spin text-primary motion-reduce:animate-none" />
      <p className="font-medium">Đang tải…</p>
      <p className="text-sm text-muted-foreground">Lần đầu có thể mất vài chục giây khi dịch vụ vừa khởi động.</p>
    </section>
  );
}