import { Card } from '@car-dealership/ui/components/card';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { MetricInfo } from './MetricInfo';
import type { MetricDefinition } from './metrics';

export const DEMO_LABEL = 'Dữ liệu demo';

/** Nhãn "Dữ liệu demo" (Req 20.8). */
export function DemoBadge() {
  return (
    <span className="inline-flex w-fit items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
      {DEMO_LABEL}
    </span>
  );
}

/** Chênh lệch so với kỳ trước, vd +8,2%; direction quyết định màu và mũi tên. */
export interface Delta {
  text: string;
  direction: 'up' | 'down' | 'flat';
}

function DeltaLine({ delta, compareLabel }: { delta: Delta; compareLabel: string }) {
  const tone =
    delta.direction === 'up'
      ? 'text-emerald-700'
      : delta.direction === 'down'
        ? 'text-red-700'
        : 'text-muted-foreground';
  return (
    <p className={"flex items-center gap-0.5 text-xs font-semibold " + tone} data-testid="metric-delta">
      {delta.direction === 'up' && <ChevronUp className="size-3.5" aria-hidden />}
      {delta.direction === 'down' && <ChevronDown className="size-3.5" aria-hidden />}
      <span>{delta.text} {compareLabel}</span>
    </p>
  );
}

/** Thẻ chỉ số: tên, nút giải thích, giá trị, chênh lệch kỳ trước và nhãn demo nếu có. */
export function MetricCard({
  metric,
  title,
  demo,
  delta,
  compareLabel = 'so với kỳ trước',
  children,
}: {
  metric: Pick<MetricDefinition, 'name' | 'formula'> & { code?: string };
  /** Nhãn hiển thị, mặc định là metric.name. */
  title?: string;
  demo?: boolean;
  delta?: Delta | null;
  compareLabel?: string;
  children: ReactNode;
}) {
  return (
    <Card className="gap-1.5 p-4" data-testid={"metric-" + (metric.code ?? metric.name)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-muted-foreground">
          {title ?? metric.name}
        </h3>
        <MetricInfo metric={metric} />
      </div>
      <div className="text-[28px] font-extrabold leading-tight tabular-nums">{children}</div>
      {delta && <DeltaLine delta={delta} compareLabel={compareLabel} />}
      {demo && <DemoBadge />}
    </Card>
  );
}