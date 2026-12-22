import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { TableState } from '@/components/data-table/tableState';
import { api, withQuery } from './client';

export interface Paged<T> {
  totalCount: number;
  items: T[];
}

/** Danh sách phân trang ở server: `keyword`, `status`, `page`, `pageSize` + lọc thêm theo `extra`. */
export function usePagedList<T>(
  key: string,
  path: string,
  state: TableState,
  extra: Record<string, string | undefined> = {},
) {
  return useQuery({
    queryKey: [key, 'list', state, extra],
    queryFn: ({ signal }) =>
      api.get<Paged<T>>(
        withQuery(path, {
          keyword: state.q,
          page: state.page,
          pageSize: state.pageSize,
          ...state.filters,
          ...extra,
        }),
        signal,
      ),
    placeholderData: keepPreviousData,
  });
}