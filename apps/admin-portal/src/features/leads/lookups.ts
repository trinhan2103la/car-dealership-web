import { useMemo } from 'react';
import { usePagedList } from '@/lib/api/hooks';
interface Named {
  id: string;
  name: string;
  openingHours?: { day: string; closed: boolean; open?: string | null; close?: string | null }[];
}
const ALL = { page: 1, pageSize: 100, q: '', filters: {} };
/** Tên Showroom và CarModel cho bộ lọc và hiển thị (tối đa 100 mỗi loại; thiếu quyền đọc thì chỉ hiện mã). */
export function useLeadLookups() {
  const showrooms = usePagedList<Named>('showrooms', '/api/admin/showrooms', ALL);
  const models = usePagedList<Named>('car-models', '/api/admin/car-models', ALL);
  return useMemo(() => {
    const showroomList = showrooms.data?.items ?? [];
    const modelList = models.data?.items ?? [];
    const showroomName = new Map(showroomList.map((s) => [s.id, s.name]));
    const modelName = new Map(modelList.map((m) => [m.id, m.name]));
    return {
      showroomOptions: showroomList.map((s) => ({ value: s.id, label: s.name })),
      modelOptions: modelList.map((m) => ({ value: m.id, label: m.name })),
      showroomName: (id?: string | null) => (id ? (showroomName.get(id) ?? '—') : '—'),
      modelName: (id?: string | null) => (id ? (modelName.get(id) ?? '—') : '—'),
      showroom: (id?: string | null) => showroomList.find((s) => s.id === id),
    };
  }, [showrooms.data, models.data]);
}
