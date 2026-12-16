import Link from 'next/link';
import { AlertTriangle, SearchX } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import { RetryButton } from '@/components/cars/retry-button';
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
        <Button asChild variant="outline">
          <Link href="/xe">Xóa bộ lọc</Link>
        </Button>
      ) : null}
    </StateBox>
  );
}

/** Trang yêu cầu vượt tổng số trang: rỗng kèm link về trang 1, giữ bộ lọc (Req 2.7). */
export function PageOutOfRange({ state, totalPages }: { state: FilterState; totalPages: number }) {
  return (
    <StateBox icon={<SearchX aria-hidden="true" className="size-7" />} title={`Không có trang ${state.page}`}>
      <p className="max-w-md text-sm text-muted-foreground">Kết quả chỉ có {totalPages} trang.</p>
      <Button asChild>
        <Link href={carListHref(withChange(state, { page: 1 }))}>Về trang 1</Link>
      </Button>
    </StateBox>
  );
}

/** Lỗi kết nối: "Thử lại". Tham số URL không hợp lệ: "Đặt lại bộ lọc". Cả hai giữ nguyên query string trên URL (Req 2.19). */
export function ErrorState({ kind }: { kind: 'error' | 'invalid' }) {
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
        <Button asChild>
          <Link href="/xe">Đặt lại bộ lọc</Link>
        </Button>
      ) : (
        <RetryButton />
      )}
    </StateBox>
  );
}