import { Card } from '@car-dealership/ui/components/card';
import type { ReactNode } from 'react';
import { MetricInfo } from './MetricInfo';
import type { MetricDefinition } from './metrics';

/** The chi so: ten + bieu tuong thong tin (tooltip ten va cong thuc) + gia tri. */
export function MetricCard({
  metric,
  title,
  children,
}: {
  metric: Pick<MetricDefinition, 'name' | 'formula'>;
  /** Nhan hien thi neu khac ten thuat ngu (mac dinh dung `metric.name`). */
  title?: string;
  children: ReactNode;
}) {
  return (
    <Card className="gap-2 p-4" data-testid={`metric-${metric.name}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-muted-foreground">{title ?? metric.name}</h3>
        <MetricInfo metric={metric} />
      </div>
      <div className="text-2xl font-extrabold tabular-nums">{children}</div>
    </Card>
  );
}
