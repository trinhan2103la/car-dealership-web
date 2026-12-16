'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@car-dealership/ui/lib/utils';
import { isActivePath, type NavItem } from '@/lib/site';

interface NavLinksProps {
  items: readonly NavItem[];
  /** `horizontal`: header desktop. `vertical`: menu mobile. */
  orientation?: 'horizontal' | 'vertical';
  /** Gọi khi chọn một mục (menu mobile dùng để đóng Sheet). */
  onNavigate?: () => void;
}

/**
 * Điều hướng chính. Client Component duy nhất của header desktop, vì cần `usePathname` để đánh dấu mục đang chọn
 * (`aria-current="page"`, không chỉ dựa vào màu).
 */
export function NavLinks({ items, orientation = 'horizontal', onNavigate }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <ul className={cn(orientation === 'horizontal' ? 'flex items-center gap-1' : 'flex flex-col gap-1')}>
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                'relative inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60',
                orientation === 'vertical' && 'w-full px-4 text-base',
                active
                  ? 'text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                // Gạch chân mục đang chọn ở desktop: thêm tín hiệu ngoài màu chữ.
                orientation === 'horizontal' &&
                  active &&
                  'after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-primary',
                orientation === 'vertical' && active && 'bg-accent',
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
