import { Button } from '@car-dealership/ui/components/button';
import { TooltipProvider } from '@car-dealership/ui/components/tooltip';
import { RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { useLeadLookups } from '../leads/lookups';
import { formatVnTime } from '../leads/types';
import { LeadBreakdown, TestDriveBreakdown, TopCarModels } from './Breakdowns';
import { ConversionFunnel } from './ConversionFunnel';
import { todayVn } from './dates';
import { DashboardFilters, defaultFilters } from './DashboardFilters';
import { countDelta, pointDelta, previousFilters } from './delta';
import { ErrorState } from './ErrorState';
import { DemoBadge, MetricCard } from './MetricCard';
import { formatCount, formatPercent, METRIC } from './metrics';
import { TrendChart } from './TrendChart';
import type {
  Dashboard,
  DashboardFilterState,
  DashboardMetrics,
} from './types';
import { useDashboard } from './useDashboard';
import { LoadingStatus, Skeleton } from '@/components/feedback/loading';

export const UNAVAILABLE_LABEL = 'Không khả dụng';

function ConversionValue({ data }: { data: Dashboard }) {
  const v = data.conversionRate?.value;
  return (
    <>
      {v === null || v === undefined
        ? (data.conversionRate?.label ?? 'Không xác định')
        : formatPercent(v)}
    </>
  );
}

function UniqueValue({ data }: { data: Dashboard }) {
  const u = data.totals?.uniqueVisitors;
  if (
    !u ||
    u.available === false ||
    u.value === null ||
    u.value === undefined
  ) {
    return (
      <span title="Dữ liệu gốc của một phần khoảng đã bị xóa theo chính sách lưu 90 ngày">
        {UNAVAILABLE_LABEL}
      </span>
    );
  }
  return <>{formatCount(u.value)}</>;
}

function driveTotal(t?: DashboardMetrics): number {
  const d = t?.testDrives;
  return (
    (d?.registered ?? 0) +
    (d?.confirmed ?? 0) +
    (d?.completed ?? 0) +
    (d?.cancelled ?? 0)
  );
}

function uniqueOf(d?: Dashboard): number | null {
  const u = d?.totals?.uniqueVisitors;
  return !u || u.available === false ? null : (u.value ?? null);
}

function Overview({
  data,
  previous,
}: {
  data: Dashboard;
  previous?: Dashboard;
}) {
  const t = data.totals;
  const p = previous?.totals;
  const demo = data.demoData;
  const compare = data.from && data.from === data.to ? 'so với ngày trước' : 'so với kỳ trước';
  const topModel = data.topCarModels?.[0];
  return (
    <>
      <section
        aria-label="Chỉ số tổng quan"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          metric={METRIC.visits}
          demo={demo?.visits}
          compareLabel={compare}
          delta={countDelta(t?.visits, p?.visits)}
        >
          {formatCount(t?.visits)}
        </MetricCard>
        <MetricCard
          metric={METRIC.uniqueVisitors}
          demo={demo?.uniqueVisitors}
          compareLabel={compare}
          delta={countDelta(uniqueOf(data), uniqueOf(previous))}
        >
          <UniqueValue data={data} />
        </MetricCard>
        <MetricCard
          metric={METRIC.pageViews}
          demo={demo?.pageViews}
          compareLabel={compare}
          delta={countDelta(t?.pageViews, p?.pageViews)}
        >
          {formatCount(t?.pageViews)}
        </MetricCard>
        <MetricCard
          metric={METRIC.carDetailViews}
          demo={demo?.carDetailViews}
          compareLabel={compare}
          delta={countDelta(t?.carDetailViews, p?.carDetailViews)}
        >
          {formatCount(t?.carDetailViews)}
        </MetricCard>
        <MetricCard
          metric={METRIC.leads}
          demo={demo?.leads}
          compareLabel={compare}
          delta={countDelta(t?.leads?.total, p?.leads?.total)}
        >
          {formatCount(t?.leads?.total)}
        </MetricCard>
        <MetricCard
          metric={METRIC.testDrives}
          demo={demo?.testDrives}
          compareLabel={compare}
          delta={countDelta(driveTotal(t), previous ? driveTotal(p) : null)}
        >
          {formatCount(driveTotal(t))}
        </MetricCard>
        <MetricCard
          metric={METRIC.conversionRate}
          demo={demo?.conversionRate}
          compareLabel={compare}
          delta={pointDelta(
            data.conversionRate?.value,
            previous?.conversionRate?.value,
          )}
        >
          <ConversionValue data={data} />
        </MetricCard>
        <MetricCard
          metric={{
            name: 'Xe được xem nhiều nhất',
            formula:
              'Mẫu xe có nhiều lượt xem chi tiết nhất trong khoảng đã chọn (cùng dữ liệu với Top 10 bên dưới).',
          }}
          demo={demo?.topCarModels}
        >
          {topModel ? (topModel.name ?? topModel.slug ?? '—') : '—'}
        </MetricCard>
      </section>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <TrendChart
          series={data.series ?? []}
          granularity={data.granularity ?? 'Day'}
          demo={data.containsDemoData}
        />
        <ConversionFunnel
          demo={demo?.conversionRate}
          steps={[
            { label: 'Lượt truy cập', value: t?.visits ?? 0 },
            { label: 'Xem chi tiết xe', value: t?.carDetailViews ?? 0 },
            { label: 'Khách hàng tiềm năng', value: t?.leads?.total ?? 0 },
            { label: 'Lịch lái thử', value: driveTotal(t) },
          ]}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <TopCarModels
          items={data.topCarModels ?? []}
          demo={demo?.topCarModels}
        />
        <LeadBreakdown leads={t?.leads} demo={demo?.leads} />
        <TestDriveBreakdown
          testDrives={t?.testDrives}
          demo={demo?.testDrives}
        />
      </div>
      {data.scopeRestricted && (
        <p className="text-sm text-muted-foreground">
          Lead và lái thử chỉ gồm showroom được gán cho bạn.
        </p>
      )}
    </>
  );
}

/** Khung chờ cùng bố cục dashboard thật: 8 thẻ, biểu đồ + phễu, 3 khối thống kê. */
function DashboardSkeleton() {
  return (
    <>
      <LoadingStatus label="Đang tải số liệu" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="grid gap-3 rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="size-5 rounded-full" />
            </div>
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]" aria-hidden>
        <div className="grid gap-3 rounded-xl border bg-card p-4">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-3 w-32" />
          <div className="flex h-64 items-end gap-2 pt-4">
            {[40, 55, 35, 70, 50, 85, 60, 75, 45, 90, 65, 80].map((h, i) => (
              <Skeleton key={i} className="flex-1 rounded-t-md rounded-b-none" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="grid content-start gap-3 rounded-xl border bg-card p-4">
          <Skeleton className="h-4 w-32" />
          {[100, 70, 45, 30].map((w, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-3" aria-hidden>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="grid gap-3 rounded-xl border bg-card p-4">
            <Skeleton className="h-4 w-40" />
            {Array.from({ length: 4 }, (_, j) => (
              <div key={j} className="flex justify-between">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3.5 w-8" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
/** Dashboard Analytics (Req 20): bộ lọc, thẻ chỉ số, biểu đồ + bảng số liệu, top 10, nhãn demo, lỗi + thử lại. */
export function AnalyticsPage() {
  const today = useMemo(() => todayVn(), []);
  const [filters, setFilters] = useState<DashboardFilterState>(() =>
    defaultFilters(today),
  );
  const lookups = useLeadLookups();
  const query = useDashboard(filters);
  const prevFilters = useMemo(() => previousFilters(filters), [filters]);
  const prevQuery = useDashboard(prevFilters ?? filters, {
    enabled: !!query.data && !query.isError && !!prevFilters,
  });
  const data = query.data;
  return (
    <TooltipProvider>
      <PageHeader
        title="Tổng quan"
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>
              {data?.lastUpdatedAt
                ? 'Số liệu cập nhật lần cuối: ' +
                  formatVnTime(data.lastUpdatedAt)
                : data
                  ? 'Chưa có số liệu tổng hợp cho khoảng này.'
                  : 'Traffic, lượt xem xe, lead và lái thử theo khoảng thời gian (giờ Việt Nam).'}
            </span>
            {data?.containsDemoData && <DemoBadge />}
          </span>
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={query.isFetching}
            onClick={() =>
              void Promise.all([query.refetch(), prevQuery.refetch()])
            }
          >
            <RefreshCw
              className={query.isFetching ? 'size-4 animate-spin' : 'size-4'}
              aria-hidden
            />
            Làm mới
          </Button>
        }
      />
      <div
        className="mt-4 grid gap-4"
        aria-busy={query.isFetching || undefined}
      >
        <DashboardFilters
          value={filters}
          today={today}
          showroomOptions={lookups.showroomOptions}
          modelOptions={lookups.modelOptions}
          onChange={setFilters}
        />
        {query.isError ? (
          <ErrorState
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        ) : data ? (
          <Overview
            data={data}
            previous={prevQuery.isError ? undefined : prevQuery.data}
          />
        ) : (
          <DashboardSkeleton />
        )}
      </div>
    </TooltipProvider>
  );
}
