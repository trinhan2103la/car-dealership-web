import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, withQuery } from '@/lib/api/client';
import type { Dashboard, DashboardFilterState } from './types';

/** Qua 10 giay khong co phan hoi thi coi la loi (Req 20.14). */
export const DASHBOARD_TIMEOUT_MS = 10_000;

export class DashboardTimeoutError extends Error {
  constructor() {
    super('Dashboard request timed out');
    this.name = 'DashboardTimeoutError';
  }
}

export function dashboardPath(f: DashboardFilterState): string {
  return withQuery('/api/admin/analytics/dashboard', {
    from: f.from,
    to: f.to,
    granularity: f.granularity,
    showroomId: f.showroomId,
    carModelId: f.carModelId,
  });
}

/** Goi dashboard voi han 10 giay: het han thi huy request va nem `DashboardTimeoutError`. */
export async function fetchDashboard(
  path: string,
  signal?: AbortSignal,
): Promise<Dashboard> {
  const controller = new AbortController();
  let timedOut = false;
  const forward = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', forward);
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, DASHBOARD_TIMEOUT_MS);
  try {
    return await api.get<Dashboard>(path, controller.signal);
  } catch (error) {
    if (timedOut) throw new DashboardTimeoutError();
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forward);
  }
}

/**
 * Dashboard theo bộ lọc đang áp dụng; đổi bộ lọc thì giữ dữ liệu cũ đến khi có dữ liệu mới.
 * Không tự retry: lỗi hoặc quá hạn hiện trạng thái lỗi với nút "Thử lại".
 */
export function useDashboard(filters: DashboardFilterState, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: [
      'analytics',
      'dashboard',
      filters.from,
      filters.to,
      filters.granularity,
      filters.showroomId,
      filters.carModelId,
    ],
    queryFn: ({ signal }) => fetchDashboard(dashboardPath(filters), signal),
    placeholderData: keepPreviousData,
    retry: false,
    enabled: options.enabled ?? true,
  });
}
