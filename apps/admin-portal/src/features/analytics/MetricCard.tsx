import { Card } from '@car-dealership/ui/components/card';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { MetricInfo } from './MetricInfo';
import type { MetricDefinition } from './metrics';

export const DEMO_LABEL = 'Dữ liệu demo';

/** Nhan "Du lieu demo" (Req 20.8) cho the/bieu do co Demo_Data. */
export function DemoBadge() {
  return (
    <span className="inline-flex w-fit items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
      {DEMO_LABEL}
    </span>
  );
}

/** Chenh lech so voi ky truoc: text đã định dạng (vd +8,2%), direction quyết định màu và mũi tên. */
export interface Delta {
  text: string;
  direction: 'up' | 'down' | 'flat';
}

function DeltaLine({ delta }: { delta: Delta }) {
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
      <span>{delta.text} so với kỳ trước</span>
    </p>
  );
}

/** The chi so: ten + bieu tuong thong tin (tooltip ten va cong thuc) + gia tri (+ chenh lech ky truoc, nhan demo neu co). */
export function MetricCard({
  metric,
  title,
  demo,
  delta,
  children,
}: {
  metric: Pick<MetricDefinition, 'name' | 'formula'>;
  /** Nhan hien thi neu khac ten thuat ngu (mac dinh dung metric.name). */
  title?: string;
  demo?: boolean;
  delta?: Delta | null;
  children: ReactNode;
}) {
  return (
    <Card className="gap-1.5 p-4" data-testid={"metric-" + metric.name}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-semibold text-muted-foreground">
          {title ?? metric.name}
        </h3>
        <MetricInfo metric={metric} />
      </div>
      <div className="text-[28px] font-extrabold leading-tight tabular-nums">{children}</div>
      {delta && <DeltaLine delta={delta} />}
      {demo && <DemoBadge />}
    </Card>
  );
}