import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback, useMemo } from 'react';
import {
  parseTableState,
  reduceTableState,
  serializeTableState,
  filterKeys,
  type TableAction,
  type TableConfig,
  type TableState,
} from './tableState';

/** Đọc/ghi trạng thái bảng trên URL (search params), giữ nguyên các search param không thuộc bảng. */
export function useTableState(cfg: TableConfig = {}) {
  const raw = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const state = useMemo(() => parseTableState(raw, cfg), [raw, cfg]);
  const dispatch = useCallback(
    (action: TableAction) => {
      const next = reduceTableState(state, action, cfg);
      const owned = new Set([
        'page', 'pageSize', 'q', 'sort',
        ...(cfg.filters ?? []).flatMap(filterKeys),
      ]);
      void navigate({
        to: '.',
        replace: true,
        search: ((prev: Record<string, unknown>) => {
          const kept = Object.fromEntries(Object.entries(prev).filter(([k]) => !owned.has(k)));
          return { ...kept, ...serializeTableState(next, cfg) };
        }) as never,
      });
    },
    [state, cfg, navigate],
  );
  return [state as TableState, dispatch] as const;
}