import { Tooltip, TooltipContent, TooltipTrigger } from '@car-dealership/ui/components/tooltip';
import { Info } from 'lucide-react';
import type { MetricDefinition } from './metrics';

/**
 * Bieu tuong thong tin canh ten chi so (Req 20.3). La `button` nen focus duoc bang Tab; Radix Tooltip mo khi hover va
 * khi focus, dong bang Esc, va gan `aria-describedby` tu dong (WAI-ARIA tooltip pattern).
 */
export function MetricInfo({ metric }: { metric: Pick<MetricDefinition, 'name' | 'formula'> }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`Giải thích chỉ số ${metric.name}`}
          className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/35"
        >
          <Info className="size-4" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm">
        <p className="font-semibold">{metric.name}</p>
        <p className="mt-0.5 font-normal">{metric.formula}</p>
      </TooltipContent>
    </Tooltip>
  );
}
