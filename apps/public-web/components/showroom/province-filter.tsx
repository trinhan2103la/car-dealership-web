import Link from 'next/link';

const chip =
  'inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** Lọc theo tỉnh/thành bằng link (trạng thái nằm trên URL `?province=`), không cần JS phía client. */
export function ProvinceFilter({ provinces, selected }: { provinces: readonly string[]; selected: string | undefined }) {
  return (
    <nav aria-label="Lọc theo tỉnh/thành">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href="/showroom"
            aria-current={selected ? undefined : 'true'}
            className={`${chip} ${selected ? 'bg-background hover:bg-accent' : 'border-primary bg-primary text-primary-foreground'}`}
          >
            Tất cả
          </Link>
        </li>
        {provinces.map((province) => {
          const active = province === selected;
          return (
            <li key={province}>
              <Link
                href={{ pathname: '/showroom', query: { province } }}
                aria-current={active ? 'true' : undefined}
                className={`${chip} ${active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-accent'}`}
              >
                {province}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
