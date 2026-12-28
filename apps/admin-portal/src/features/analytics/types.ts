/** Khop `GET /api/admin/analytics/dashboard` (BFF chuyen tiep DashboardDto cua Core; xem packages/core-api-types). */
export type Granularity = 'Day' | 'Week' | 'Month';

export const GRANULARITY_LABEL: Record<Granularity, string> = { Day: 'Ngày', Week: 'Tuần', Month: 'Tháng' };

export interface UniqueVisitors {
  value?: number | null;
  available?: boolean;
}

export interface LeadCounts {
  consultation?: number;
  testDrive?: number;
  showroomContact?: number;
  total?: number;
}

export interface TestDriveCounts {
  registered?: number;
  confirmed?: number;
  completed?: number;
  cancelled?: number;
}

export interface DashboardMetrics {
  visits?: number;
  uniqueVisitors?: UniqueVisitors;
  pageViews?: number;
  carDetailViews?: number;
  leads?: LeadCounts;
  testDrives?: TestDriveCounts;
}

export interface DashboardBucket extends DashboardMetrics {
  start?: string;
  end?: string;
}

export interface ConversionRate {
  value?: number | null;
  label?: string | null;
}

export interface TopCarModel {
  carModelId?: string;
  name?: string | null;
  slug?: string | null;
  views?: number;
  containsDemoData?: boolean;
}

export interface UnsupportedMetric {
  notSupported?: boolean;
  label?: string | null;
}

export interface DemoDataFlags {
  visits?: boolean;
  uniqueVisitors?: boolean;
  pageViews?: boolean;
  carDetailViews?: boolean;
  topCarModels?: boolean;
  leads?: boolean;
  testDrives?: boolean;
  conversionRate?: boolean;
}

export interface Dashboard {
  from?: string;
  to?: string;
  granularity?: Granularity;
  totals?: DashboardMetrics;
  conversionRate?: ConversionRate;
  series?: DashboardBucket[] | null;
  topCarModels?: TopCarModel[] | null;
  sales?: { revenue?: UnsupportedMetric; vehiclesSold?: UnsupportedMetric; salesOrders?: UnsupportedMetric };
  containsDemoData?: boolean;
  demoData?: DemoDataFlags;
  scopeRestricted?: boolean;
  lastUpdatedAt?: string | null;
}

/** Bo loc dang ap dung len dashboard. `preset` chi de danh dau nut dang chon; `from`/`to` la gia tri gui di. */
export interface DashboardFilterState {
  preset: 7 | 30 | 90 | 'custom';
  from: string;
  to: string;
  granularity: Granularity;
  showroomId: string;
  carModelId: string;
}
