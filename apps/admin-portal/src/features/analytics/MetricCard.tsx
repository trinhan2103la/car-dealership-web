import { Card } from '@car-dealership/ui/components/card';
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

/** The chi so: ten + bieu tuong thong tin (tooltip ten va cong thuc) + gia tri (+ nhan demo neu co). */
export function MetricCard({
  metric,
  title,
  demo,
  children,
}: {
  metric: Pick<MetricDefinition, 'name' | 'formula'>;
  /** Nhan hien thi neu khac ten thuat ngu (mac dinh dung `metric.name`). */
  title?: string;
  demo?: boolean;
  children: ReactNode;
}) {
  return (
    <Card className="gap-2 p-4" data-testid={`metric-${metric.name}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-muted-foreground">
          {title ?? metric.name}
        </h3>
        <MetricInfo metric={metric} />
      </div>
      <div className="text-2xl font-extrabold tabular-nums">{children}</div>
      {demo && <DemoBadge />}
    </Card>
  );
}
