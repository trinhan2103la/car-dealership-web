import { cn } from '@car-dealership/ui/lib/utils';
import { Loader2 } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

/** Khối giữ chỗ có hiệu ứng ánh sáng chạy qua (CSS `.skeleton` trong index.css). */
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={cn('skeleton rounded-md', className)} style={style} />;
}

/** Vòng xoay nhỏ, dùng trong nút hoặc cạnh chữ. */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden className={cn('size-4 animate-spin text-primary motion-reduce:animate-none', className)} />;
}

/** Thông báo "đang tải" chỉ cho trình đọc màn hình; phần nhìn thấy là skeleton. */
export function LoadingStatus({ label = 'Đang tải dữ liệu' }: { label?: string }) {
  return (
    <span role="status" aria-live="polite" className="sr-only">
      {label}
    </span>
  );
}

/** Sau `ms` mới trả true: chỉ hiện gợi ý "máy chủ đang khởi động" khi chờ lâu. */
function useSlow(ms: number) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return slow;
}

/** Màn chờ toàn trang (lúc mở app, kiểm phiên đăng nhập). Chờ quá 4 giây thì giải thích lý do. */
export function PageLoader({ label = 'Đang tải Admin Portal' }: { label?: string }) {
  const slow = useSlow(4000);
  return (
    <main className="grid min-h-svh place-items-center bg-background p-6">
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-4 text-center">
        <div className="relative grid size-14 place-items-center">
          <span className="absolute inset-0 rounded-full border-4 border-primary/15" />
          <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-primary motion-reduce:animate-none" />
          <span className="text-sm font-extrabold text-primary">CD</span>
        </div>
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className={cn('max-w-xs text-xs text-muted-foreground transition-opacity duration-500', slow ? 'opacity-100' : 'opacity-0')}>
          Máy chủ đang khởi động lại sau thời gian nghỉ, lần đầu có thể mất tới một phút.
        </p>
      </div>
    </main>
  );
}

/** Các dòng giữ chỗ cho bảng: mỗi ô một thanh có độ dài khác nhau cho tự nhiên. */
export function SkeletonRows({ rows = 6, columns }: { rows?: number; columns: number }) {
  const widths = ['w-3/4', 'w-1/2', 'w-2/3', 'w-1/3', 'w-5/6'];
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} className="border-b last:border-0">
          {Array.from({ length: columns }, (_, c) => (
            <td key={c} className="px-4 py-3.5">
              <Skeleton className={cn('h-4', widths[(r + c) % widths.length])} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Khung chờ cho một khối nội dung (form, trang chi tiết): vài dòng tiêu đề và trường. */
export function FormSkeleton({ fields = 4, children }: { fields?: number; children?: ReactNode }) {
  return (
    <div className="grid gap-5">
      <LoadingStatus />
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="grid gap-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
      {children}
    </div>
  );
}
