import { Button } from '@car-dealership/ui/components/button';
import { useRouter } from '@tanstack/react-router';
import { RotateCw, WifiOff } from 'lucide-react';
import { errorMessage } from '@/lib/api/problem';

/** Lỗi toàn trang khi không mở được phiên (máy chủ không phản hồi, mất mạng): nói rõ lý do và cho thử lại. */
export function PageError({ error, reset }: { error: unknown; reset?: () => void }) {
  const router = useRouter();
  const retry = () => {
    reset?.();
    void router.invalidate();
  };
  return (
    <main className="grid min-h-svh place-items-center bg-background p-6">
      <div role="alert" className="flex max-w-sm flex-col items-center gap-3 rounded-2xl border bg-card p-8 text-center shadow-sm">
        <span className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
          <WifiOff aria-hidden className="size-6" />
        </span>
        <h1 className="text-base font-bold">Không tải được Admin Portal</h1>
        <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
        <Button type="button" onClick={retry}>
          <RotateCw aria-hidden className="size-4" />
          Thử lại
        </Button>
      </div>
    </main>
  );
}
