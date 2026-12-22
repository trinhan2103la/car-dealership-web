import { cn } from '@car-dealership/ui/lib/utils';
import type { ComponentProps, ReactNode } from 'react';

/** Công tắc bật/tắt theo thiết kế (`.switch`), vẫn là `<input type="checkbox">` nên bàn phím và trình đọc màn hình dùng bình thường. */
export function Switch({
  label,
  hint,
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-2.5 text-sm', className)}>
      <span className="relative mt-0.5 h-[22px] w-10 flex-none">
        <input type="checkbox" role="switch" className="peer absolute inset-0 z-10 m-0 cursor-pointer opacity-0" {...props} />
        <span className="absolute inset-0 rounded-full bg-slate-300 transition peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
        <span className="absolute left-[3px] top-[3px] size-4 rounded-full bg-white shadow-sm transition peer-checked:translate-x-[18px]" />
      </span>
      <span>
        <b className="font-semibold">{label}</b>
        {hint && <span className="block text-[13px] text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}