import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@car-dealership/ui/components/tooltip';
import { Info } from 'lucide-react';
import type { MetricDefinition } from './metrics';

/** Nút thông tin cạnh tên chỉ số (Req 20.3): focus được bằng Tab, tooltip mở khi hover/focus, Esc để đóng. */
export function MetricInfo({
  metric,
}: {
  metric: Pick<MetricDefinition, 'name' | 'formula'>;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`Giải thích chỉ số ${metric.name}`}
          className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-slate-100 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/35"
        >
          <Info className="size-4" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end" className="w-72 max-w-sm">
        <p className="font-semibold text-foreground">{metric.name}</p>
        <p className="mt-1 text-slate-600">{metric.formula}</p>
      </TooltipContent>
    </Tooltip>
  );
}
