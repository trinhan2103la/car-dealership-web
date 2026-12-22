import { cn } from '@car-dealership/ui/lib/utils';
import { AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

const TONES = {
  red: { cls: 'border-red-200 bg-red-50 text-red-800', icon: AlertTriangle },
  amber: { cls: 'border-amber-200 bg-amber-50 text-amber-800', icon: AlertTriangle },
  blue: { cls: 'border-blue-200 bg-blue-50 text-blue-800', icon: Info },
  green: { cls: 'border-green-200 bg-green-50 text-green-800', icon: CheckCircle2 },
} satisfies Record<string, { cls: string; icon: LucideIcon }>;

/** Hộp thông báo theo thiết kế (`.alert a-red|a-amber|a-blue|a-green`). */
export function Alert({
  tone = 'blue',
  className,
  children,
  ...props
}: ComponentProps<'div'> & { tone?: keyof typeof TONES }) {
  const { cls, icon: Icon } = TONES[tone];
  return (
    <div className={cn('flex gap-3 rounded-[10px] border px-3.5 py-3 text-sm', cls, className)} {...props}>
      <Icon className="mt-0.5 size-4 flex-none" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}