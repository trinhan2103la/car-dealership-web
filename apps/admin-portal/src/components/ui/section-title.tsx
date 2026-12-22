import type { ComponentProps } from 'react';
import { cn } from '@car-dealership/ui/lib/utils';

export function SectionTitle({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('text-xs font-bold uppercase tracking-wider text-muted-foreground', className)} {...props} />;
}