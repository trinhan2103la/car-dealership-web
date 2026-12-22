import { Button } from '@car-dealership/ui/components/button';
import { Input } from '@car-dealership/ui/components/input';
import { Label } from '@car-dealership/ui/components/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@car-dealership/ui/components/table';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { NativeSelect } from '@/components/ui/native-select';
import { errorMessage } from '@/lib/api/problem';
import { FilterBar } from './filters';
import {
  DEFAULT_PAGE_SIZES,
  MAX_QUERY_LENGTH,
  type TableAction,
  type TableConfig,
  type TableState,
} from './tableState';

export interface DataTableProps<T> {
  /** Tên bảng cho trình đọc màn hình. */
  caption: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  data: readonly T[];
  /** Tổng số bản ghi theo bộ lọc hiện tại (không chỉ trang này). */
  total: number;
  state: TableState;
  dispatch: (action: TableAction) => void;
  config?: TableConfig;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  searchLabel?: string;
  /** Ẩn ô tìm kiếm khi màn hình không hỗ trợ `q`. */
  hideSearch?: boolean;
  emptyMessage?: string;
  getRowId?: (row: T) => string;
  toolbar?: ReactNode;
  /** Hàng mở rộng ngay dưới một dòng (ví dụ chi tiết thay đổi); trả 
ull để không hiện. Nên là một <TableRow>. */
  renderSubRow?: (row: T) => ReactNode;
}

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Bảng dùng chung: phân trang, tìm kiếm, sắp xếp và lọc ở SERVER (TanStack Table chế độ manual). Mọi trạng thái nằm
 * ở `state` (thường là URL, xem `useTableState`); component chỉ phát `dispatch`.
 */
export function DataTable<T>({
  caption,
  columns,
  data,
  total,
  state,
  dispatch,
  config = {},
  isLoading,
  error,
  onRetry,
  searchLabel = 'Tìm kiếm',
  hideSearch,
  emptyMessage = 'Không có dữ liệu.',
  getRowId,
  toolbar,
  renderSubRow,
}: DataTableProps<T>) {
  const table = useReactTable({
    data: data as T[],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    getRowId,
  });

  const [text, setText] = useState(state.q);
  useEffect(() => setText(state.q), [state.q]);
  useEffect(() => {
    if (text.trim() === state.q) return;
    const t = setTimeout(() => dispatch({ type: 'q', q: text }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [text, state.q, dispatch]);

  const pageCount = Math.max(1, Math.ceil(total / state.pageSize));
  const sizes = config.pageSizeOptions ?? DEFAULT_PAGE_SIZES;
  const from = total === 0 ? 0 : (state.page - 1) * state.pageSize + 1;
  const to = Math.min(total, state.page * state.pageSize);

  const toggleSort = (id: string) => {
    const cur = state.sort;
    if (!cur || cur.id !== id) dispatch({ type: 'sort', sort: { id, desc: false } });
    else if (!cur.desc) dispatch({ type: 'sort', sort: { id, desc: true } });
    else dispatch({ type: 'sort', sort: undefined });
  };

  return (
    <section className="min-w-0 overflow-hidden rounded-[14px] border bg-card shadow-sm">
      <div className="flex flex-wrap items-center gap-2.5 border-b p-3.5">
        {!hideSearch && (
          <div className="relative min-w-56 flex-1">
            <Label htmlFor="table-search" className="sr-only">{searchLabel}</Label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
            <Input
              id="table-search"
              type="search"
              maxLength={MAX_QUERY_LENGTH}
              placeholder={searchLabel}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="h-[38px] rounded-lg pl-9"
            />
          </div>
        )}
        {config.filters && (
          <FilterBar filters={config.filters} state={state} dispatch={dispatch} />
        )}
        {toolbar && <div className="ml-auto flex items-center gap-2">{toolbar}</div>}
      </div>
      {error ? (
        <div role="alert" className="m-3.5 flex items-center gap-3 rounded-lg border border-destructive/50 p-3 text-sm text-destructive">
          <span>{errorMessage(error)}</span>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              Thử lại
            </Button>
          )}
        </div>
      ) : (
        <div className="min-w-0 overflow-x-auto" aria-busy={isLoading || undefined}>
          <Table className="text-sm">
            <caption className="sr-only">{caption}</caption>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id} className="hover:bg-transparent">
                  {hg.headers.map((h) => {
                    const sortable =
                      h.column.columnDef.enableSorting !== false &&
                      (!config.sortable || config.sortable.includes(h.column.id));
                    const active = state.sort?.id === h.column.id ? state.sort : undefined;
                    return (
                      <TableHead
                        key={h.id}
                        aria-sort={active ? (active.desc ? 'descending' : 'ascending') : undefined}
                        className="h-10 whitespace-nowrap bg-muted px-3.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {h.isPlaceholder ? null : sortable ? (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 font-semibold uppercase hover:text-foreground"
                            onClick={() => toggleSort(h.column.id)}
                          >
                            {flexRender(h.column.columnDef.header, h.getContext())}
                            {active ? (
                              active.desc ? <ArrowDown className="size-3.5" aria-hidden /> : <ArrowUp className="size-3.5" aria-hidden />
                            ) : (
                              <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />
                            )}
                          </button>
                        ) : (
                          flexRender(h.column.columnDef.header, h.getContext())
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    Đang tải…
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    {emptyMessage}
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <Fragment key={row.id}><TableRow className="hover:bg-slate-50">
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="px-3.5 py-3">{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                  {renderSubRow?.(row.original)}
                </Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
      <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-[13px] text-muted-foreground">
        <span aria-live="polite">
          Hiển thị <span>{from}–{to} / {total}</span>
        </span>
        <div className="flex items-center gap-3">
          <Label htmlFor="table-page-size" className="font-normal">Số dòng</Label>
          <NativeSelect
            id="table-page-size"
            className="h-8"
            value={state.pageSize}
            onChange={(e) => dispatch({ type: 'pageSize', pageSize: Number(e.target.value) })}
          >
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </NativeSelect>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Trước"
            disabled={state.page <= 1}
            onClick={() => dispatch({ type: 'page', page: state.page - 1 })}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <span className="text-foreground">
            Trang {state.page} / {pageCount}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label="Sau"
            disabled={state.page >= pageCount}
            onClick={() => dispatch({ type: 'page', page: state.page + 1 })}
          >
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      </nav>
    </section>
  );
}