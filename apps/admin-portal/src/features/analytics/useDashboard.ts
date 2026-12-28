import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, withQuery } from '@/lib/api/client';
import type { Dashboard, DashboardFilterState } from './types';

export function dashboardPath(f: DashboardFilterState): string {
  return withQuery('/api/admin/analytics/dashboard', {
    from: f.from,
    to: f.to,
    granularity: f.granularity,
    showroomId: f.showroomId,
    carModelId: f.carModelId,
  });
}

/** Dashboard theo bo loc dang ap dung; bo loc doi thi giu du lieu cu cho den khi co du lieu moi (khong nhay ve 0). */
export function useDashboard(filters: DashboardFilterState) {
  return useQuery({
    queryKey: ['analytics', 'dashboard', filters.from, filters.to, filters.granularity, filters.showroomId, filters.carModelId],
    queryFn: ({ signal }) => api.get<Dashboard>(dashboardPath(filters), signal),
    placeholderData: keepPreviousData,
  });
}
