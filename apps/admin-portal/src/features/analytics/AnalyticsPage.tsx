import { TooltipProvider } from '@car-dealership/ui/components/tooltip';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { useLeadLookups } from '../leads/lookups';
import {
  LeadBreakdown,
  SalesNotSupported,
  TestDriveBreakdown,
  TopCarModels,
} from './Breakdowns';
import { todayVn } from './dates';
import { DashboardFilters, defaultFilters } from './DashboardFilters';
import { ErrorState } from './ErrorState';
import { MetricCard } from './MetricCard';
import { formatCount, formatPercent, METRIC } from './metrics';
import { TrendChart } from './TrendChart';
import type { Dashboard, DashboardFilterState } from './types';
import { useDashboard } from './useDashboard';
import { formatVnTime } from '../leads/types';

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

function Overview({ data }: { data: Dashboard }) {
  const t = data.totals;
  const demo = data.demoData;
  const drives = t?.testDrives;
  return (
    <>
      <section
        aria-label="Chỉ số tổng quan"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard metric={METRIC.visits} demo={demo?.visits}>
          {formatCount(t?.visits)}
        </MetricCard>
        <MetricCard metric={METRIC.uniqueVisitors} demo={demo?.uniqueVisitors}>
          <UniqueValue data={data} />
        </MetricCard>
        <MetricCard metric={METRIC.pageViews} demo={demo?.pageViews}>
          {formatCount(t?.pageViews)}
        </MetricCard>
        <MetricCard metric={METRIC.carDetailViews} demo={demo?.carDetailViews}>
          {formatCount(t?.carDetailViews)}
        </MetricCard>
        <MetricCard metric={METRIC.leads} demo={demo?.leads}>
          {formatCount(t?.leads?.total)}
        </MetricCard>
        <MetricCard metric={METRIC.testDrives} demo={demo?.testDrives}>
          {formatCount(
            (drives?.registered ?? 0) +
              (drives?.confirmed ?? 0) +
              (drives?.completed ?? 0) +
              (drives?.cancelled ?? 0),
          )}
        </MetricCard>
        <MetricCard metric={METRIC.conversionRate} demo={demo?.conversionRate}>
          <ConversionValue data={data} />
        </MetricCard>
      </section>
      <SalesNotSupported sales={data.sales} />
      <TrendChart
        series={data.series ?? []}
        granularity={data.granularity ?? 'Day'}
        demo={data.containsDemoData}
      />
      <div className="grid gap-3 lg:grid-cols-3">
        <TopCarModels
          items={data.topCarModels ?? []}
          demo={demo?.topCarModels}
        />
        <LeadBreakdown leads={t?.leads} demo={demo?.leads} />
        <TestDriveBreakdown testDrives={drives} demo={demo?.testDrives} />
      </div>
      <p className="text-sm text-muted-foreground">
        {data.lastUpdatedAt
          ? `Cập nhật lúc ${formatVnTime(data.lastUpdatedAt)} (GMT+7)`
          : 'Chưa có số liệu tổng hợp cho khoảng này.'}
        {data.scopeRestricted
          ? ' Lead và lái thử chỉ gồm showroom được gán cho bạn.'
          : ''}
      </p>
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

  return (
    <TooltipProvider>
      <PageHeader
        title="Analytics"
        description="Traffic, lượt xem xe, lead và lái thử theo khoảng thời gian (giờ Việt Nam)."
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
        ) : query.data ? (
          <Overview data={query.data} />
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
