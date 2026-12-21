import type { ComponentProps } from 'react';
import { cn } from '@car-dealership/ui/lib/utils';

/** `<select>` gốc theo kiểu shadcn: dùng cho bộ lọc/chọn nhanh vì bàn phím và trình đọc màn hình hỗ trợ sẵn. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}