import { describe, expect, it } from 'vitest';
import {
  dateRangeToIso,
  parseTableState,
  reduceTableState,
  serializeTableState,
  type TableConfig,
} from './tableState';

const cfg: TableConfig = {
  sortable: ['name', 'createdAt'],
  filters: [
    { key: 'status', label: 'Trạng thái', type: 'select', options: [{ value: 'Active', label: 'A' }, { value: 'Inactive', label: 'I' }] },
    { key: 'created', label: 'Ngày', type: 'date-range' },
    { key: 'mine', label: 'Của tôi', type: 'checkbox' },
  ],
};

describe('parseTableState', () => {
  it('mặc định', () => {
    expect(parseTableState({}, cfg)).toEqual({ page: 1, pageSize: 20, q: '', sort: undefined, filters: {} });
  });
  it('đọc page, pageSize, q, sort', () => {
    const s = parseTableState({ page: '3', pageSize: '50', q: ' vios ', sort: '-name' }, cfg);
    expect(s).toMatchObject({ page: 3, pageSize: 50, q: 'vios', sort: { id: 'name', desc: true } });
  });
  it.each([['0'], ['-1'], ['1.5'], ['abc']])('page %s → 1', (page) => {
    expect(parseTableState({ page }, cfg).page).toBe(1);
  });
  it('pageSize ngoài danh sách → mặc định', () => {
    expect(parseTableState({ pageSize: '33' }, cfg).pageSize).toBe(20);
  });
  it('q dài hơn 100 ký tự → bỏ', () => {
    expect(parseTableState({ q: 'a'.repeat(101) }, cfg).q).toBe('');
    expect(parseTableState({ q: 'a'.repeat(100) }, cfg).q).toHaveLength(100);
  });
  it('sort ngoài danh sách cho phép → bỏ', () => {
    expect(parseTableState({ sort: 'password' }, cfg).sort).toBeUndefined();
  });
  it('lọc: select ngoài options, ngày sai, biên đảo ngược → bỏ', () => {
    const s = parseTableState({ status: 'Hacked', createdFrom: '2026-02-30', createdTo: '2026-01-01', mine: 'yes' }, cfg);
    expect(s.filters).toEqual({ createdTo: '2026-01-01' });
    const ok = parseTableState({ status: 'Active', createdFrom: '2026-01-01', createdTo: '2026-01-31', mine: 'true' }, cfg);
    expect(ok.filters).toEqual({ status: 'Active', createdFrom: '2026-01-01', createdTo: '2026-01-31', mine: 'true' });
    expect(parseTableState({ createdFrom: '2026-03-01', createdTo: '2026-01-31' }, cfg).filters).toEqual({});
  });
  it('giới hạn pageSize riêng (Lead tối đa 50, Audit mặc định 50)', () => {
    const lead: TableConfig = { pageSizeOptions: [10, 20, 50], defaultPageSize: 20 };
    expect(parseTableState({ pageSize: '100' }, lead).pageSize).toBe(20);
    const audit: TableConfig = { pageSizeOptions: [10, 20, 50, 100], defaultPageSize: 50 };
    expect(parseTableState({}, audit).pageSize).toBe(50);
    expect(parseTableState({ pageSize: '100' }, audit).pageSize).toBe(100);
  });
});

describe('reduceTableState', () => {
  const base = parseTableState({ page: '4', q: 'x', sort: 'name' }, cfg);
  it('đổi trang giữ nguyên phần còn lại', () => {
    expect(reduceTableState(base, { type: 'page', page: 5 }, cfg)).toMatchObject({ page: 5, q: 'x' });
  });
  it.each([
    { type: 'q', q: 'abc' },
    { type: 'pageSize', pageSize: 50 },
    { type: 'sort', sort: { id: 'createdAt', desc: true } },
    { type: 'filter', key: 'status', value: 'Active' },
  ] as const)('đổi %j → về trang 1', (action) => {
    expect(reduceTableState(base, action, cfg).page).toBe(1);
  });
  it('bỏ lọc bằng value rỗng', () => {
    const withF = reduceTableState(base, { type: 'filter', key: 'status', value: 'Active' }, cfg);
    expect(reduceTableState(withF, { type: 'filter', key: 'status', value: undefined }, cfg).filters).toEqual({});
  });
});

describe('serializeTableState', () => {
  it('bỏ giá trị mặc định', () => {
    expect(serializeTableState(parseTableState({}, cfg), cfg)).toEqual({
      page: undefined, pageSize: undefined, q: undefined, sort: undefined,
    });
  });
  it('round-trip', () => {
    const s = parseTableState({ page: '2', pageSize: '10', q: 'a', sort: '-name', status: 'Active' }, cfg);
    expect(parseTableState(serializeTableState(s, cfg), cfg)).toEqual(s);
  });
});

describe('dateRangeToIso', () => {
  it('đổi theo UTC+7', () => {
    expect(dateRangeToIso('2026-01-01', '2026-01-31')).toEqual({
      from: '2025-12-31T17:00:00.000Z',
      to: '2026-01-31T16:59:59.999Z',
    });
    expect(dateRangeToIso()).toEqual({ from: undefined, to: undefined });
  });
});