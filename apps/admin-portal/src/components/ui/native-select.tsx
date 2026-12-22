import { cn } from '@car-dealership/ui/lib/utils';
import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';

/** `<select>` gốc theo kiểu thiết kế (bo góc, mũi tên): bàn phím và trình đọc màn hình hỗ trợ sẵn. */
export function NativeSelect({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <span className="relative inline-flex">
      <select
        className={cn(
          'h-[38px] w-full appearance-none rounded-lg border border-input bg-card py-1.5 pl-3 pr-9 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
    </span>
  );
}