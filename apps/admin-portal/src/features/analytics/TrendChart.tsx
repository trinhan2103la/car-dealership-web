import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ChartContainer,
  ChartTooltip,
  XAxis,
  YAxis,
  type ChartConfig,
} from '@car-dealership/ui/components/chart';
import { ChevronDown } from 'lucide-react';
import { DemoBadge } from './MetricCard';
import { formatCount } from './metrics';
import {
  GRANULARITY_LABEL,
  type DashboardBucket,
  type Granularity,
} from './types';

function compactTick(n: number): string {
  return n >= 1000
    ? (n / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'k'
    : String(n);
}

const CONFIG: ChartConfig = {
  visits: { label: 'Lượt truy cập', color: '#2563eb' },
  pageViews: { label: 'Lượt xem trang', color: '#93c5fd' },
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
const WEEKDAY = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'UTC',
  weekday: 'long',
});

function fmt(date: string | undefined, f: Intl.DateTimeFormat): string {
  if (!date) return '';
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : f.format(d);
}

/** Tên kỳ: ngày → `dd/MM/yyyy`; tuần/tháng → `dd/MM/yyyy - dd/MM/yyyy`. */
export function bucketLabel(
  b: DashboardBucket,
  granularity: Granularity,
): string {
  if (granularity === 'Day' || !b.end || b.end === b.start)
    return fmt(b.start, DMY);
  return `${fmt(b.start, DMY)} - ${fmt(b.end, DMY)}`;
}

interface TipRow {
  name: string;
  value: number;
  color: string;
}

/** Tooltip của biểu đồ: thẻ trắng, tiêu đề kỳ, mỗi series một dòng có chấm màu. */
function ChartTip({
  active,
  label,
  rows,
}: {
  active?: boolean;
  label?: string;
  rows: TipRow[];
}) {
  if (!active || rows.length === 0) return null;
  return (
    <div className="min-w-44 rounded-xl border border-slate-200 bg-popover px-3.5 py-2.5 text-[13px] shadow-lg shadow-slate-900/10">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      <ul className="grid gap-1">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-slate-600">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ background: r.color }}
              />
              {r.name}
            </span>
            <b className="tabular-nums text-foreground">
              {formatCount(r.value)}
            </b>
          </li>
        ))}
      </ul>
    </div>
  );
}

type TipProps = {
  active?: boolean;
  payload?: readonly {
    name?: unknown;
    value?: unknown;
    color?: string;
    payload?: { full?: string };
  }[];
};

function areaTip({ active, payload }: TipProps) {
  const rows = (payload ?? []).map((p) => ({
    name: String(p.name ?? ''),
    value: Number(p.value ?? 0),
    color: p.color ?? '#64748b',
  }));
  return (
    <ChartTip active={active} label={payload?.[0]?.payload?.full} rows={rows} />
  );
}

const DAY_BARS = [
  { key: 'visits', label: 'Lượt truy cập', color: '#2563eb' },
  { key: 'pageViews', label: 'Lượt xem trang', color: '#93c5fd' },
  { key: 'carDetailViews', label: 'Xem chi tiết xe', color: '#0ea5e9' },
  { key: 'leads', label: 'Khách hàng tiềm năng', color: '#10b981' },
] as const;

/** Biểu đồ theo kỳ kèm bảng số liệu (Req 20.1). Lọc một ngày thì hiện biểu đồ cột các chỉ số của ngày đó. */
export function TrendChart({
  series,
  granularity,
  demo,
}: {
  series: readonly DashboardBucket[];
  granularity: Granularity;
  demo?: boolean;
}) {
  const singleDay =
    series.length === 1 &&
    (!series[0]!.end || series[0]!.end === series[0]!.start);
  const points = series.map((b) => ({
    label:
      granularity === 'Day'
        ? fmt(b.start, DM)
        : `${fmt(b.start, DM)}-${fmt(b.end, DM)}`,
    full: bucketLabel(b, granularity),
    visits: b.visits ?? 0,
    pageViews: b.pageViews ?? 0,
  }));
  const day = series[0];
  const bars = day
    ? DAY_BARS.map((m) => ({
        ...m,
        value:
          m.key === 'leads'
            ? (day.leads?.total ?? 0)
            : ((day[m.key] as number | undefined) ?? 0),
      }))
    : [];

  return (
    <section
      aria-labelledby="an-trend-title"
      className="grid gap-3 rounded-xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="an-trend-title" className="text-base font-bold">
              {singleDay
                ? 'Hoạt động trong ngày'
                : 'Lượt truy cập & lượt xem trang'}
            </h2>
            {demo && <DemoBadge />}
          </div>
          <p className="text-xs text-muted-foreground">
            {singleDay && day
              ? `${WEEKDAY.format(new Date(`${day.start}T00:00:00Z`))}, ${fmt(day.start, DMY)}`
              : `Theo ${GRANULARITY_LABEL[granularity].toLowerCase()}`}{' '}
            · đã loại truy cập của bot
          </p>
        </div>
        {!singleDay && (
          <ul
            className="m-0 flex list-none items-center gap-4 p-0 text-xs text-muted-foreground"
            aria-label="Chú giải"
          >
            {Object.entries(CONFIG).map(([key, v]) => (
              <li key={key} className="flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2.5 rounded-full"
                  style={{ background: v.color }}
                />
                {v.label}
              </li>
            ))}
          </ul>
        )}
      </div>
      {series.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">
          Chưa có số liệu trong khoảng đã chọn.
        </p>
      ) : (
        <>
          <div aria-hidden="true">
            {singleDay ? (
              <ChartContainer
                config={CONFIG}
                className="aspect-auto h-72 w-full"
              >
                <BarChart
                  data={bars}
                  margin={{ left: 4, right: 12, top: 16 }}
                  barCategoryGap="28%"
                >
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    allowDecimals={false}
                    tickFormatter={compactTick}
                  />
                  <ChartTooltip
                    cursor={{ fill: 'rgba(148,163,184,0.12)' }}
                    content={({ active, payload }: TipProps) => {
                      const p = payload?.[0]?.payload as
                        | (typeof bars)[number]
                        | undefined;
                      return (
                        <ChartTip
                          active={active}
                          label={p?.label}
                          rows={
                            p
                              ? [
                                  {
                                    name: 'Số lượng',
                                    value: p.value,
                                    color: p.color,
                                  },
                                ]
                              : []
                          }
                        />
                      );
                    }}
                  />
                  <Bar
                    dataKey="value"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive={false}
                    label={{ position: 'top', fontSize: 12, fontWeight: 600 }}
                  >
                    {bars.map((b) => (
                      <Cell key={b.key} fill={b.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            ) : (
              <ChartContainer
                config={CONFIG}
                className="aspect-auto h-72 w-full"
              >
                <AreaChart
                  data={points}
                  margin={{ left: 4, right: 12, top: 8 }}
                >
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
                    width={44}
                    allowDecimals={false}
                    tickFormatter={compactTick}
                  />
                  <ChartTooltip
                    cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }}
                    content={areaTip}
                  />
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
                      activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                      isAnimationActive={false}
                    />
                  ))}
                </AreaChart>
              </ChartContainer>
            )}
          </div>
          <details className="group rounded-lg border bg-slate-50/60">
            <summary className="flex cursor-pointer select-none items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-slate-600 hover:text-foreground">
              <ChevronDown
                aria-hidden
                className="size-4 -rotate-90 transition-transform group-open:rotate-0"
              />
              Xem dạng bảng
            </summary>
            <div className="max-h-80 overflow-auto border-t bg-card">
              <table className="w-full border-collapse text-sm">
                <caption className="sr-only">
                  Số liệu theo kỳ (thay thế biểu đồ)
                </caption>
                <thead className="sticky top-0 z-10 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-left">
                      Kỳ
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Lượt truy cập
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Khách truy cập
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Lượt xem trang
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Xem chi tiết xe
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Khách hàng tiềm năng
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {series.map((b) => (
                    <tr
                      key={b.start + '-' + b.end}
                      className="border-t even:bg-slate-50/50 hover:bg-blue-50/40"
                    >
                      <th
                        scope="row"
                        className="whitespace-nowrap px-4 py-2 text-left font-medium text-foreground"
                      >
                        {bucketLabel(b, granularity)}
                      </th>
                      <td className="px-4 py-2 text-right">
                        {formatCount(b.visits)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {b.uniqueVisitors?.available === false ||
                        b.uniqueVisitors?.value == null ? (
                          <span className="text-muted-foreground">
                            Không khả dụng
                          </span>
                        ) : (
                          formatCount(b.uniqueVisitors.value)
                        )}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {formatCount(b.pageViews)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {formatCount(b.carDetailViews)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {formatCount(b.leads?.total)}
                      </td>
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
