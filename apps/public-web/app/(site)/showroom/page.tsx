import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, MapPin } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import { ProvinceFilter } from '@/components/showroom/province-filter';
import { ShowroomCard } from '@/components/showroom/showroom-card';
import { getPublicShowrooms } from '@/lib/bff/showrooms';
import { filterByProvince, provincesOf } from '@/lib/showroom-view';

export const metadata: Metadata = {
  title: 'Hệ thống showroom',
  description: 'Danh sách showroom, địa chỉ, số điện thoại và giờ mở cửa. Chọn tỉnh/thành để xem showroom gần bạn.',
};

/** `?province=` có thể lặp (mảng): lấy giá trị đầu, bỏ khoảng trắng. */
function firstParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

/** Req 4: Showroom Active (BFF đã lọc), lọc tỉnh/thành trên URL. Nút Lead (Req 4.7) chờ P6 nên chưa hiển thị. */
export default async function ShowroomPage({ searchParams }: PageProps<'/showroom'>) {
  const province = firstParam((await searchParams).province);
  // Req 4.1: sắp theo tỉnh/thành rồi theo tên A→Z (BFF chỉ sắp theo tên).
  const all = [...(await getPublicShowrooms())].sort(
    (a, b) => (a.province ?? '').localeCompare(b.province ?? '', 'vi') || a.name.localeCompare(b.name, 'vi'),
  );
  const provinces = provincesOf(all);
  const rows = filterByProvince(all, province);
  const now = new Date();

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

      {provinces.length > 0 ? (
        <div className="mt-6">
          <ProvinceFilter provinces={provinces} selected={province} />
        </div>
      ) : null}

      {rows.length > 0 ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {rows.map((showroom) => (
            <ShowroomCard key={showroom.id} showroom={showroom} now={now} />
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            <MapPin aria-hidden="true" className="size-7" />
          </span>
          <h2 className="text-lg font-semibold">
            {province ? 'Chưa có showroom ở khu vực này' : 'Chưa có thông tin showroom'}
          </h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {province
              ? 'Thử chọn “Tất cả” hoặc tỉnh/thành khác.'
              : 'Vui lòng quay lại sau, hoặc liên hệ hotline ở cuối trang.'}
          </p>
          {province ? (
            <Button asChild variant="outline">
              <Link href="/showroom">Xem tất cả</Link>
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
