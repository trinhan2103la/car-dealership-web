'use client';

import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { buttonVariants } from '@car-dealership/ui/components/button';
import { UrlLink } from '@/components/navigation/url-link';
import { ProvinceFilter, showroomHref } from './province-filter';

export interface ShowroomItem {
  id: string;
  province?: string;
  /** Thẻ showroom đã render ở server (Server Component), client chỉ chọn thẻ nào hiện. */
  card: ReactNode;
}

/** `?province=` có thể lặp: lấy giá trị đầu, bỏ khoảng trắng. */
export function selectedProvince(params: Pick<URLSearchParams, 'get'>): string | undefined {
  const value = params.get('province')?.trim();
  return value ? value : undefined;
}

/** Phần hiển thị thuần (nhận `selected`): dùng làm fallback lúc prerender và để test. */
export function ShowroomBrowserView({
  provinces,
  items,
  selected,
}: {
  provinces: readonly string[];
  items: readonly ShowroomItem[];
  selected: string | undefined;
}) {
  const rows = selected ? items.filter((item) => item.province === selected) : items;
  return (
    <>
      {provinces.length > 0 ? (
        <div className="mt-6">
          <ProvinceFilter provinces={provinces} selected={selected} />
        </div>
      ) : null}
      {rows.length > 0 ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {rows.map((item) => (
            <div key={item.id} className="contents">
              {item.card}
            </div>
          ))}
        </div>
      ) : (
        <div role="status" className="mt-8 flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            <MapPin aria-hidden="true" className="size-7" />
          </span>
          <h2 className="text-lg font-semibold">Chưa có showroom ở khu vực này</h2>
          <p className="max-w-md text-sm text-muted-foreground">Thử chọn “Tất cả” hoặc tỉnh/thành khác.</p>
          <UrlLink href={showroomHref(undefined)} className={buttonVariants({ variant: 'outline' })}>
            Xem tất cả
          </UrlLink>
        </div>
      )}
    </>
  );
}

/** Đọc tỉnh đang chọn từ URL và lọc ngay ở trình duyệt (danh sách đầy đủ đã có trong HTML tĩnh). */
export function ShowroomBrowser(props: { provinces: readonly string[]; items: readonly ShowroomItem[] }) {
  const selected = selectedProvince(useSearchParams());
  return <ShowroomBrowserView {...props} selected={selected} />;
}