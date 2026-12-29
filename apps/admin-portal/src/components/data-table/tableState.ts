/**
 * Trạng thái bảng lưu trên URL (page, pageSize, q, sort, lọc); hàm thuần, `useTableState` nối với router.
 * Giá trị không hợp lệ → về mặc định, không báo lỗi.
 */
export const DEFAULT_PAGE_SIZES = [10, 20, 50, 100] as const;
export const MAX_QUERY_LENGTH = 100;

export type FilterDef =
  | { key: string; label: string; type: 'select'; options: readonly { value: string; label: string }[] }
  | { key: string; label: string; type: 'checkbox' }
  /** Văn bản tự do (≤ 100 ký tự, đã trim), ví dụ mã thực thể. pattern (nếu có) lọc giá trị sai về mặc định. */
  | { key: string; label: string; type: 'text'; pattern?: RegExp }
  /** Hai biên ngày (yyyy-MM-dd, Asia/Ho_Chi_Minh) ở khóa `${key}From` và `${key}To`. */
  | { key: string; label: string; type: 'date-range' };

export interface TableConfig {
  pageSizeOptions?: readonly number[];
  defaultPageSize?: number;
  /** Cột được phép sắp xếp; sort ngoài danh sách bị bỏ. Bỏ trống = không giới hạn. */
  sortable?: readonly string[];
  filters?: readonly FilterDef[];
}

export interface TableState {
  page: number;
  pageSize: number;
  q: string;
  sort?: { id: string; desc: boolean };
  filters: Record<string, string>;
}

export type RawSearch = Record<string, unknown>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function pageSizes(cfg: TableConfig) {
  const options = cfg.pageSizeOptions ?? DEFAULT_PAGE_SIZES;
  const def = cfg.defaultPageSize ?? 20;
  return { options, def: options.includes(def) ? def : options[0]! };
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined;
}

function isRealDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

/** Khóa URL của một bộ lọc (date-range có hai khóa). */
export function filterKeys(f: FilterDef): string[] {
  return f.type === 'date-range' ? [`${f.key}From`, `${f.key}To`] : [f.key];
}

export function parseTableState(raw: RawSearch, cfg: TableConfig = {}): TableState {
  const { options, def } = pageSizes(cfg);
  const pageNum = Number(str(raw.page));
  const page = Number.isInteger(pageNum) && pageNum >= 1 ? pageNum : 1;
  const sizeNum = Number(str(raw.pageSize));
  const pageSize = options.includes(sizeNum) ? sizeNum : def;
  const qRaw = str(raw.q)?.trim() ?? '';
  const q = qRaw.length <= MAX_QUERY_LENGTH ? qRaw : '';

  let sort: TableState['sort'];
  const sortRaw = str(raw.sort);
  if (sortRaw) {
    const desc = sortRaw.startsWith('-');
    const id = desc ? sortRaw.slice(1) : sortRaw;
    if (id && (!cfg.sortable || cfg.sortable.includes(id))) sort = { id, desc };
  }

  const filters: Record<string, string> = {};
  for (const f of cfg.filters ?? []) {
    if (f.type === 'select') {
      const v = str(raw[f.key]);
      if (v !== undefined && f.options.some((o) => o.value === v)) filters[f.key] = v;
    } else if (f.type === 'checkbox') {
      if (str(raw[f.key]) === 'true') filters[f.key] = 'true';
    } else if (f.type === 'text') {
      const v = str(raw[f.key])?.trim();
      if (v && v.length <= MAX_QUERY_LENGTH && (!f.pattern || f.pattern.test(v))) filters[f.key] = v;
    } else {
      const from = str(raw[`${f.key}From`]);
      const to = str(raw[`${f.key}To`]);
      if (from && isRealDate(from)) filters[`${f.key}From`] = from;
      if (to && isRealDate(to)) filters[`${f.key}To`] = to;
      const a = filters[`${f.key}From`];
      const b = filters[`${f.key}To`];
      // Biên đảo ngược → bỏ cả hai thay vì gọi API với khoảng rỗng.
      if (a && b && a > b) {
        delete filters[`${f.key}From`];
        delete filters[`${f.key}To`];
      }
    }
  }
  return { page, pageSize, q, sort, filters };
}

/** Ra object search cho URL: bỏ giá trị mặc định để URL ngắn và ổn định. */
export function serializeTableState(state: TableState, cfg: TableConfig = {}): Record<string, string | number | undefined> {
  const { def } = pageSizes(cfg);
  return {
    page: state.page > 1 ? state.page : undefined,
    pageSize: state.pageSize !== def ? state.pageSize : undefined,
    q: state.q || undefined,
    sort: state.sort ? `${state.sort.desc ? '-' : ''}${state.sort.id}` : undefined,
    ...state.filters,
  };
}

export type TableAction =
  | { type: 'page'; page: number }
  | { type: 'pageSize'; pageSize: number }
  | { type: 'q'; q: string }
  | { type: 'sort'; sort: TableState['sort'] }
  | { type: 'filter'; key: string; value: string | undefined }
  | { type: 'filters'; values: Record<string, string | undefined> }
  | { type: 'reset' };

/** Mọi thay đổi trừ đổi trang đều về trang 1 (Req 26.1). */
export function reduceTableState(state: TableState, action: TableAction, cfg: TableConfig = {}): TableState {
  switch (action.type) {
    case 'page':
      return { ...state, page: Math.max(1, Math.floor(action.page)) };
    case 'pageSize':
      return parseTableState(
        { ...serializeTableState(state, cfg), pageSize: action.pageSize, page: 1 },
        cfg,
      );
    case 'q':
      return { ...state, q: action.q.trim().slice(0, MAX_QUERY_LENGTH), page: 1 };
    case 'sort':
      return { ...state, sort: action.sort, page: 1 };
    case 'filter':
    case 'filters': {
      const filters = { ...state.filters };
      const values = action.type === 'filter' ? { [action.key]: action.value } : action.values;
      for (const [key, value] of Object.entries(values)) {
        if (value === undefined || value === '') delete filters[key];
        else filters[key] = value;
      }
      return parseTableState({ ...serializeTableState({ ...state, filters }, cfg), page: 1 }, cfg);
    }
    case 'reset':
      return parseTableState({}, cfg);
  }
}

/** Đổi khoảng ngày Asia/Ho_Chi_Minh (UTC+7, không DST) sang hai biên ISO, biên cuối là ngày kèm hết ngày. */
export function dateRangeToIso(from?: string, to?: string): { from?: string; to?: string } {
  return {
    from: from ? new Date(`${from}T00:00:00+07:00`).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999+07:00`).toISOString() : undefined,
  };
}