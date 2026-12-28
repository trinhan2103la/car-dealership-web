import {
  Area,
  AreaChart,
  CartesianGrid,
  ChartContainer,
  ChartTooltip,
  XAxis,
  YAxis,
  type ChartConfig,
} from '@car-dealership/ui/components/chart';
import { DemoBadge } from './MetricCard';
import { formatCount } from './metrics';
import { GRANULARITY_LABEL, type DashboardBucket, type Granularity } from './types';

function compactTick(n: number): string {
  return n >= 1000 ? (n / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'k' : String(n);
}

const CONFIG: ChartConfig = {
  visits: { label: 'Visit', color: '#2563eb' },
  pageViews: { label: 'Page_View', color: '#93c5fd' },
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
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="an-trend-title" className="text-base font-bold">
              Lượt truy cập & lượt xem trang
            </h2>
            {demo && <DemoBadge />}
          </div>
          <p className="text-xs text-muted-foreground">
            Theo {GRANULARITY_LABEL[granularity].toLowerCase()} · loại Bot_Traffic
          </p>
        </div>
        <ul className="m-0 flex list-none items-center gap-4 p-0 text-xs text-muted-foreground" aria-label="Chú giải">
          {Object.entries(CONFIG).map(([key, v]) => (
            <li key={key} className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-sm" style={{ background: v.color }} />
              {v.label}
            </li>
          ))}
        </ul>
      </div>
      {series.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">
          Chưa có số liệu trong khoảng đã chọn.
        </p>
      ) : (
        <>
          <div aria-hidden="true">
            <ChartContainer config={CONFIG} className="aspect-auto h-72 w-full">
              <AreaChart data={points} margin={{ left: 4, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  allowDecimals={false}
                  tickFormatter={compactTick}
                />
                <ChartTooltip />
                {Object.entries(CONFIG).map(([key, v]) => (
                  <Area
                    key={key}
                    dataKey={key}
                    name={v.label}
                    type="monotone"
                    stroke={'var(--color-' + key + ')'}
                    fill={'var(--color-' + key + ')'}
                    fillOpacity={key === 'visits' ? 0.12 : 0.2}
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </AreaChart>
            </ChartContainer>
          </div>
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer select-none py-1">Xem dạng bảng (hỗ trợ trình đọc màn hình)</summary>
            <div className="max-h-64 overflow-auto">
              <table className="w-full text-left">
                <caption className="sr-only">Số liệu theo kỳ (thay thế biểu đồ)</caption>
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
                    <tr key={b.start + '-' + b.end}>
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
            </div>
          </details>
        </>
      )}
    </section>
  );
}