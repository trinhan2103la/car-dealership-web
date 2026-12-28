import {
  CartesianGrid,
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  Line,
  LineChart,
  XAxis,
  YAxis,
  type ChartConfig,
} from '@car-dealership/ui/components/chart';
import { DemoBadge } from './MetricCard';
import { formatCount } from './metrics';
import type { DashboardBucket, Granularity } from './types';

const CONFIG: ChartConfig = {
  visits: { label: 'Visit', color: '#2563eb' },
  pageViews: { label: 'Page_View', color: '#7c3aed' },
  carDetailViews: { label: 'Car_Detail_View', color: '#059669' },
  leads: { label: 'Lead', color: '#d97706' },
};

const DM = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
});
const DMY = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

function fmt(date: string | undefined, f: Intl.DateTimeFormat): string {
  if (!date) return '';
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : f.format(d);
}

/** Ten ky: ngay -> `dd/MM/yyyy`; tuan/thang -> `dd/MM/yyyy - dd/MM/yyyy` (ky dau/cuoi co the bi cat theo khoang chon). */
export function bucketLabel(
  b: DashboardBucket,
  granularity: Granularity,
): string {
  if (granularity === 'Day' || !b.end || b.end === b.start)
    return fmt(b.start, DMY);
  return `${fmt(b.start, DMY)} - ${fmt(b.end, DMY)}`;
}

/**
 * Bieu do theo ky (Recharts qua shadcn chart) kem bang du lieu thay the cho trinh doc man hinh (Req 20.1, A11y):
 * bieu do an voi cong nghe ho tro (`aria-hidden`), bang `sr-only` co day du so lieu tung ky.
 */
export function TrendChart({
  series,
  granularity,
  demo,
}: {
  series: readonly DashboardBucket[];
  granularity: Granularity;
  demo?: boolean;
}) {
  const points = series.map((b) => ({
    label:
      granularity === 'Day'
        ? fmt(b.start, DM)
        : `${fmt(b.start, DM)}-${fmt(b.end, DM)}`,
    visits: b.visits ?? 0,
    pageViews: b.pageViews ?? 0,
    carDetailViews: b.carDetailViews ?? 0,
    leads: b.leads?.total ?? 0,
  }));
  return (
    <section
      aria-labelledby="an-trend-title"
      className="grid gap-2 rounded-xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="an-trend-title" className="text-base font-bold">
          Xu hướng theo kỳ
        </h2>
        {demo && <DemoBadge />}
      </div>
      {series.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">
          Chưa có số liệu trong khoảng đã chọn.
        </p>
      ) : (
        <>
          <div aria-hidden="true">
            <ChartContainer config={CONFIG} className="aspect-auto h-64 w-full">
              <LineChart data={points} margin={{ left: 4, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  allowDecimals={false}
                />
                <ChartTooltip />
                <ChartLegend />
                {Object.entries(CONFIG).map(([key, v]) => (
                  <Line
                    key={key}
                    dataKey={key}
                    name={v.label}
                    stroke={`var(--color-${key})`}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ChartContainer>
          </div>
          <table className="sr-only">
            <caption>Số liệu theo kỳ (thay thế biểu đồ)</caption>
            <thead>
              <tr>
                <th scope="col">Kỳ</th>
                <th scope="col">Visit</th>
                <th scope="col">Unique_Visitor</th>
                <th scope="col">Page_View</th>
                <th scope="col">Car_Detail_View</th>
                <th scope="col">Lead</th>
              </tr>
            </thead>
            <tbody>
              {series.map((b) => (
                <tr key={`${b.start}-${b.end}`}>
                  <th scope="row">{bucketLabel(b, granularity)}</th>
                  <td>{formatCount(b.visits)}</td>
                  <td>
                    {b.uniqueVisitors?.available === false ||
                    b.uniqueVisitors?.value == null
                      ? 'Không khả dụng'
                      : formatCount(b.uniqueVisitors.value)}
                  </td>
                  <td>{formatCount(b.pageViews)}</td>
                  <td>{formatCount(b.carDetailViews)}</td>
                  <td>{formatCount(b.leads?.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
