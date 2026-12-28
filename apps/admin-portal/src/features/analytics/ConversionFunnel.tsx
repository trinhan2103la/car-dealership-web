import { Card } from '@car-dealership/ui/components/card';
import { DemoBadge } from './MetricCard';
import { formatCount } from './metrics';

export interface FunnelStep {
  label: string;
  value: number;
}

/** Phieu chuyen doi: Visit -> Car_Detail_View -> Lead -> Test_Drive. Chieu rong thanh theo ty le so voi buoc dau. */
export function ConversionFunnel({ steps, demo }: { steps: readonly FunnelStep[]; demo?: boolean }) {
  const max = Math.max(...steps.map((s) => s.value), 0);
  return (
    <Card className="gap-3 p-4" role="region" aria-labelledby="an-funnel-title">
      <div>
        <div className="flex items-center gap-2">
          <h2 id="an-funnel-title" className="text-base font-bold">Phễu chuyển đổi</h2>
          {demo && <DemoBadge />}
        </div>
        <p className="text-xs text-muted-foreground">Từ truy cập đến Lead</p>
      </div>
      <ol className="grid gap-2">
        {steps.map((s) => {
          const pct = max > 0 ? Math.max((s.value / max) * 100, s.value > 0 ? 6 : 0) : 0;
          return (
            <li key={s.label} className="relative overflow-hidden rounded-lg bg-slate-100 px-3 py-2">
              <span aria-hidden className="absolute inset-y-0 left-0 rounded-lg bg-blue-200" style={{ width: pct + '%' }} />
              <span className="relative block text-xs text-slate-600">{s.label}</span>
              <b className="relative block text-lg font-extrabold tabular-nums">{formatCount(s.value)}</b>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}