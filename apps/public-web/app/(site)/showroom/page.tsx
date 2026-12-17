import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronRight, MapPin } from 'lucide-react';
import { ShowroomBrowser, ShowroomBrowserView, type ShowroomItem } from '@/components/showroom/showroom-browser';
import { ShowroomCard } from '@/components/showroom/showroom-card';
import { getPublicShowrooms } from '@/lib/bff/showrooms';
import { provincesOf } from '@/lib/showroom-view';

export const metadata: Metadata = {
  title: 'Hệ thống showroom',
  description: 'Danh sách showroom, địa chỉ, số điện thoại và giờ mở cửa. Chọn tỉnh/thành để xem showroom gần bạn.',
};

/**
 * Req 4: Showroom Active (BFF đã lọc). Trang tĩnh (ISR 60 s + tag `showrooms`): HTML chứa toàn bộ danh sách, lọc tỉnh/thành
 * (`?province=`) chạy ở trình duyệt nên bấm lọc không tải lại trang. Trạng thái mở cửa tính ở client theo giờ hiện tại.
 * Nút Lead (Req 4.7) chờ P6 nên chưa hiển thị.
 */
export default async function ShowroomPage() {
  // Req 4.1: sắp theo tỉnh/thành rồi theo tên A→Z (BFF chỉ sắp theo tên).
  const all = [...(await getPublicShowrooms())].sort(
    (a, b) => (a.province ?? '').localeCompare(b.province ?? '', 'vi') || a.name.localeCompare(b.name, 'vi'),
  );
  const provinces = provincesOf(all);
  const items: ShowroomItem[] = all.map((showroom) => ({
    id: showroom.id,
    province: showroom.province,
    card: <ShowroomCard showroom={showroom} />,
  }));

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="rounded-sm hover:text-foreground">
          Trang chủ
        </Link>
        <ChevronRight aria-hidden="true" className="size-4" />
        <span aria-current="page" className="text-foreground">
          Showroom
        </span>
      </nav>

      <h1 className="mt-4 text-3xl font-bold tracking-tight">Hệ thống showroom</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Chọn tỉnh/thành để xem showroom gần bạn. Giờ mở cửa theo múi giờ Việt Nam (UTC+7).
      </p>

      {items.length > 0 ? (
        // `useSearchParams` trong trang tĩnh cần Suspense; fallback (HTML tĩnh) là danh sách đầy đủ, chưa lọc.
        <Suspense fallback={<ShowroomBrowserView provinces={provinces} items={items} selected={undefined} />}>
          <ShowroomBrowser provinces={provinces} items={items} />
        </Suspense>
      ) : (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            <MapPin aria-hidden="true" className="size-7" />
          </span>
          <h2 className="text-lg font-semibold">Chưa có thông tin showroom</h2>
          <p className="max-w-md text-sm text-muted-foreground">Vui lòng quay lại sau, hoặc liên hệ hotline ở cuối trang.</p>
        </div>
      )}
    </div>
  );
}