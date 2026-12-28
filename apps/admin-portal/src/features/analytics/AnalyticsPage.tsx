import { Button } from '@car-dealership/ui/components/button';
import { TooltipProvider } from '@car-dealership/ui/components/tooltip';
import { RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { useLeadLookups } from '../leads/lookups';
import { formatVnTime } from '../leads/types';
import {
  LeadBreakdown,
  SalesNotSupported,
  TestDriveBreakdown,
  TopCarModels,
} from './Breakdowns';
import { ConversionFunnel } from './ConversionFunnel';
import { todayVn } from './dates';
import { DashboardFilters, defaultFilters } from './DashboardFilters';
import { countDelta, pointDelta, previousFilters } from './delta';
import { ErrorState } from './ErrorState';
import { DemoBadge, MetricCard } from './MetricCard';
import { formatCount, formatPercent, METRIC } from './metrics';
import { TrendChart } from './TrendChart';
import type { Dashboard, DashboardFilterState, DashboardMetrics } from './types';
import { useDashboard } from './useDashboard';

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
  return (d?.registered ?? 0) + (d?.confirmed ?? 0) + (d?.completed ?? 0) + (d?.cancelled ?? 0);
}

function uniqueOf(d?: Dashboard): number | null {
  const u = d?.totals?.uniqueVisitors;
  return !u || u.available === false ? null : (u.value ?? null);
}

function Overview({ data, previous }: { data: Dashboard; previous?: Dashboard }) {
  const t = data.totals;
  const p = previous?.totals;
  const demo = data.demoData;
  const topModel = data.topCarModels?.[0];
  return (
    <>
      <section
        aria-label="Chỉ số tổng quan"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard metric={METRIC.visits} title="Visit Count" demo={demo?.visits} delta={countDelta(t?.visits, p?.visits)}>
          {formatCount(t?.visits)}
        </MetricCard>
        <MetricCard metric={METRIC.uniqueVisitors} title="Unique Visitor" demo={demo?.uniqueVisitors} delta={countDelta(uniqueOf(data), uniqueOf(previous))}>
          <UniqueValue data={data} />
        </MetricCard>
        <MetricCard metric={METRIC.pageViews} title="Page View Count" demo={demo?.pageViews} delta={countDelta(t?.pageViews, p?.pageViews)}>
          {formatCount(t?.pageViews)}
        </MetricCard>
        <MetricCard metric={METRIC.carDetailViews} title="Car Detail View Count" demo={demo?.carDetailViews} delta={countDelta(t?.carDetailViews, p?.carDetailViews)}>
          {formatCount(t?.carDetailViews)}
        </MetricCard>
        <MetricCard metric={METRIC.leads} title="Lead Count" demo={demo?.leads} delta={countDelta(t?.leads?.total, p?.leads?.total)}>
          {formatCount(t?.leads?.total)}
        </MetricCard>
        <MetricCard metric={METRIC.testDrives} title="Test Drive Count" demo={demo?.testDrives} delta={countDelta(driveTotal(t), previous ? driveTotal(p) : null)}>
          {formatCount(driveTotal(t))}
        </MetricCard>
        <MetricCard
          metric={METRIC.conversionRate}
          title="Conversion Rate"
          demo={demo?.conversionRate}
          delta={pointDelta(data.conversionRate?.value, previous?.conversionRate?.value)}
        >
          <ConversionValue data={data} />
        </MetricCard>
        <MetricCard
          metric={{
            name: 'Top_Car_Model',
            formula: 'Mẫu xe có nhiều Car_Detail_View nhất trong khoảng đã chọn (cùng dữ liệu với danh sách Top 10 bên dưới).',
          }}
          title="Xe được xem nhiều nhất"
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
            { label: 'Visit', value: t?.visits ?? 0 },
            { label: 'Car_Detail_View', value: t?.carDetailViews ?? 0 },
            { label: 'Lead hợp lệ', value: t?.leads?.total ?? 0 },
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
        <TestDriveBreakdown testDrives={t?.testDrives} demo={demo?.testDrives} />
      </div>
      <SalesNotSupported sales={data.sales} />
      {data.scopeRestricted && (
        <p className="text-sm text-muted-foreground">
          Lead và lái thử chỉ gồm showroom được gán cho bạn.
        </p>
      )}
    </>
  );
}

/** Dashboard Analytics (Req 20): bo loc, the chi so, bieu do + bang thay the, top 10, nhan, loi + thu lai. */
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
                ? 'Số liệu cập nhật lần cuối: ' + formatVnTime(data.lastUpdatedAt) + ' (Daily_Aggregate, giờ Asia/Ho_Chi_Minh)'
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
            onClick={() => void Promise.all([query.refetch(), prevQuery.refetch()])}
          >
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} aria-hidden />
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
          <Overview data={data} previous={prevQuery.isError ? undefined : prevQuery.data} />
        ) : (
          <p
            role="status"
            className="rounded-xl border bg-card p-6 text-center text-muted-foreground"
          >
            Đang tải số liệu…
          </p>
        )}
      </div>
    </TooltipProvider>
  );
}