import { TooltipProvider } from '@car-dealership/ui/components/tooltip';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { useLeadLookups } from '../leads/lookups';
import { todayVn } from './dates';
import { DashboardFilters, defaultFilters } from './DashboardFilters';
import { MetricCard } from './MetricCard';
import { formatCount, formatPercent, METRIC } from './metrics';
import type { Dashboard, DashboardFilterState } from './types';
import { useDashboard } from './useDashboard';

function ConversionValue({ data }: { data: Dashboard }) {
  const v = data.conversionRate?.value;
  return <>{v === null || v === undefined ? (data.conversionRate?.label ?? 'Không xác định') : formatPercent(v)}</>;
}

/** Dashboard Analytics (Req 20). Phan 1: bo loc, kiem tra khoang, the chi so, tooltip. */
export function AnalyticsPage() {
  const today = useMemo(() => todayVn(), []);
  const [filters, setFilters] = useState<DashboardFilterState>(() => defaultFilters(today));
  const lookups = useLeadLookups();
  const query = useDashboard(filters);
  const data = query.data;
  const totals = data?.totals;

  return (
    <TooltipProvider>
      <PageHeader title="Analytics" description="Traffic, lượt xem xe, lead và lái thử theo khoảng thời gian (giờ Việt Nam)." />
      <div className="mt-4 grid gap-4">
        <DashboardFilters
          value={filters}
          today={today}
          showroomOptions={lookups.showroomOptions}
          modelOptions={lookups.modelOptions}
          onChange={setFilters}
        />
        {data && totals && (
          <section aria-label="Chỉ số tổng quan" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard metric={METRIC.visits}>{formatCount(totals.visits)}</MetricCard>
            <MetricCard metric={METRIC.uniqueVisitors}>{formatCount(totals.uniqueVisitors?.value)}</MetricCard>
            <MetricCard metric={METRIC.pageViews}>{formatCount(totals.pageViews)}</MetricCard>
            <MetricCard metric={METRIC.carDetailViews}>{formatCount(totals.carDetailViews)}</MetricCard>
            <MetricCard metric={METRIC.leads}>{formatCount(totals.leads?.total)}</MetricCard>
            <MetricCard metric={METRIC.testDrives}>
              {formatCount(
                (totals.testDrives?.registered ?? 0) +
                  (totals.testDrives?.confirmed ?? 0) +
                  (totals.testDrives?.completed ?? 0) +
                  (totals.testDrives?.cancelled ?? 0),
              )}
            </MetricCard>
            <MetricCard metric={METRIC.conversionRate}>
              <ConversionValue data={data} />
            </MetricCard>
          </section>
        )}
      </div>
    </TooltipProvider>
  );
}
