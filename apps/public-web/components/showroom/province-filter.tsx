'use client';

import { UrlLink } from '@/components/navigation/url-link';

const chip =
  'inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

export function showroomHref(province: string | undefined): string {
  return province ? `/showroom?${new URLSearchParams({ province }).toString()}` : '/showroom';
}

/**
 * Lọc theo tỉnh/thành. Trạng thái nằm trên URL `?province=`; mỗi chip là `<a href>` thật (không JS vẫn dùng được),
 * có JS thì chỉ đổi URL tại chỗ, danh sách lọc ngay ở trình duyệt mà không tải lại trang.
 */
export function ProvinceFilter({ provinces, selected }: { provinces: readonly string[]; selected: string | undefined }) {
  return (
    <nav aria-label="Lọc theo tỉnh/thành">
      <ul className="flex flex-wrap gap-2">
        <li>
          <UrlLink
            href={showroomHref(undefined)}
            aria-current={selected ? undefined : 'true'}
            className={`${chip} ${selected ? 'bg-background hover:bg-accent' : 'border-primary bg-primary text-primary-foreground'}`}
          >
            Tất cả
          </UrlLink>
        </li>
        {provinces.map((province) => {
          const active = province === selected;
          return (
            <li key={province}>
              <UrlLink
                href={showroomHref(province)}
                aria-current={active ? 'true' : undefined}
                className={`${chip} ${active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-accent'}`}
              >
                {province}
              </UrlLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}