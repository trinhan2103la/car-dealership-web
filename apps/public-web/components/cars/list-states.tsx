import { AlertTriangle, Loader2, RotateCw, SearchX } from 'lucide-react';
import { Button, buttonVariants } from '@car-dealership/ui/components/button';
import { UrlLink } from '@/components/navigation/url-link';
import { carListHref, withChange, type FilterState } from '@/lib/filters-url';

function StateBox({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">{icon}</span>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}

/** Không có xe khớp: nút "Xóa bộ lọc" xóa toàn bộ query string (Req 2.18). */
export function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <StateBox icon={<SearchX aria-hidden="true" className="size-7" />} title="Không tìm thấy mẫu xe phù hợp">
      <p className="max-w-md text-sm text-muted-foreground">
        {hasFilters ? 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa.' : 'Hiện chưa có mẫu xe nào được đăng. Vui lòng quay lại sau.'}
      </p>
      {hasFilters ? (
        <UrlLink href="/xe" mode="replace" className={buttonVariants({ variant: 'outline' })}>
          Xóa bộ lọc
        </UrlLink>
      ) : null}
    </StateBox>
  );
}

/** Trang yêu cầu vượt tổng số trang: rỗng kèm link về trang 1, giữ bộ lọc (Req 2.7). */
export function PageOutOfRange({ state, totalPages }: { state: FilterState; totalPages: number }) {
  return (
    <StateBox icon={<SearchX aria-hidden="true" className="size-7" />} title={`Không có trang ${state.page}`}>
      <p className="max-w-md text-sm text-muted-foreground">Kết quả chỉ có {totalPages} trang.</p>
      <UrlLink href={carListHref(withChange(state, { page: 1 }))} mode="replace" className={buttonVariants()}>
        Về trang 1
      </UrlLink>
    </StateBox>
  );
}

/**
 * Lỗi kết nối: "Thử lại" (gọi lại dữ liệu ở client). Tham số URL không hợp lệ: "Đặt lại bộ lọc". Cả hai giữ nguyên
 * query string trên URL (Req 2.19).
 */
export function ErrorState({ kind, onRetry }: { kind: 'error' | 'invalid'; onRetry?: () => void }) {
  return (
    <StateBox
      icon={<AlertTriangle aria-hidden="true" className="size-7" />}
      title={kind === 'invalid' ? 'Bộ lọc trên đường dẫn không hợp lệ' : 'Không tải được danh sách xe'}
    >
      <p className="max-w-md text-sm text-muted-foreground">
        {kind === 'invalid'
          ? 'Một số tham số trên đường dẫn không đúng. Hãy đặt lại bộ lọc để xem toàn bộ mẫu xe.'
          : 'Dịch vụ phản hồi chậm hoặc đang gián đoạn. Vui lòng thử lại sau ít giây.'}
      </p>
      {kind === 'invalid' ? (
        <UrlLink href="/xe" mode="replace" className={buttonVariants()}>
          Đặt lại bộ lọc
        </UrlLink>
      ) : onRetry ? (
        <Button onClick={onRetry}>
          <RotateCw aria-hidden="true" />
          Thử lại
        </Button>
      ) : null}
    </StateBox>
  );
}

/**
 * Chưa có dữ liệu (lần đầu, server chưa lấy được vì BFF đang cold start): khung giữ chỗ cùng kích thước thẻ xe để không
 * nhảy bố cục, kèm thông báo cho trình đọc màn hình.
 */
export function ResultsLoading() {
  return (
    <div className="mt-4">
      <p role="status" aria-live="polite" className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
        Đang tải danh sách xe… Lần đầu có thể mất vài chục giây khi dịch vụ vừa khởi động.
      </p>
      <ul aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex flex-col overflow-hidden rounded-xl border bg-card">
            <div className="aspect-[16/10] animate-pulse bg-muted motion-reduce:animate-none" />
            <div className="grid gap-2 p-4">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}