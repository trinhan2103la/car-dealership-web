import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataTable } from './DataTable';
import {
  parseTableState,
  reduceTableState,
  type TableConfig,
  type TableAction,
} from './tableState';

interface Row { id: string; name: string }
const rows: Row[] = Array.from({ length: 95 }, (_, i) => ({ id: String(i), name: `Xe ${i}` }));
const columns = [
  { accessorKey: 'name', header: 'Tên', id: 'name' },
  { accessorKey: 'id', header: 'Mã', id: 'id', enableSorting: false },
];
const cfg: TableConfig = {
  sortable: ['name'],
  filters: [
    { key: 'status', label: 'Trạng thái', type: 'select', options: [{ value: 'Active', label: 'Hoạt động' }] },
    { key: 'created', label: 'Ngày tạo', type: 'date-range' },
  ],
};

/** Giả lập server: lọc theo q, cắt trang. */
function Harness({ config = cfg, onAction }: { config?: TableConfig; onAction?: (a: TableAction) => void }) {
  const [state, setState] = useState(() => parseTableState({}, config));
  const dispatch = (a: TableAction) => {
    onAction?.(a);
    setState((s) => reduceTableState(s, a, config));
  };
  const filtered = rows.filter((r) => r.name.includes(state.q));
  const page = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);
  return (
    <DataTable caption="Xe" columns={columns} data={page} total={filtered.length} state={state} dispatch={dispatch} config={config} getRowId={(r) => r.id} />
  );
}

afterEach(() => vi.useRealTimers());

describe('DataTable', () => {
  it('chuyển trang và hiển thị phạm vi', async () => {
    render(<Harness />);
    expect(screen.getByText('1–20 / 95')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sau' }));
    expect(screen.getByText('21–40 / 95')).toBeInTheDocument();
    expect(screen.getByText('Xe 20')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trước' })).toBeEnabled();
  });

  it('đổi pageSize → về trang 1; chỉ có các lựa chọn cấu hình', async () => {
    render(<Harness config={{ ...cfg, pageSizeOptions: [10, 20, 50], defaultPageSize: 20 }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sau' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Số dòng' }));
    expect(screen.queryByRole('option', { name: '100' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('option', { name: '50' }));
    expect(screen.getByText('Trang 1 / 2')).toBeInTheDocument();
  });

  it('tìm kiếm có debounce rồi về trang 1', () => {
    vi.useFakeTimers();
    const spy = vi.fn();
    render(<Harness onAction={spy} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sau' }));
    fireEvent.change(screen.getByLabelText('Tìm kiếm'), { target: { value: 'Xe 9' } });
    expect(spy).toHaveBeenCalledTimes(1); // mới chỉ có hành động đổi trang
    act(() => void vi.advanceTimersByTime(300));
    expect(spy).toHaveBeenLastCalledWith({ type: 'q', q: 'Xe 9' });
    expect(screen.getByText(/Trang 1 \//)).toBeInTheDocument();
  });

  it('sắp xếp: chỉ cột cho phép có nút; vòng tăng → giảm → bỏ', async () => {
    const spy = vi.fn();
    render(<Harness onAction={spy} />);
    expect(screen.queryByRole('button', { name: 'Mã' })).not.toBeInTheDocument();
    const btn = screen.getByRole('button', { name: 'Tên' });
    await userEvent.click(btn);
    expect(screen.getByRole('columnheader', { name: 'Tên' })).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(btn);
    expect(screen.getByRole('columnheader', { name: 'Tên' })).toHaveAttribute('aria-sort', 'descending');
    await userEvent.click(btn);
    expect(screen.getByRole('columnheader', { name: 'Tên' })).not.toHaveAttribute('aria-sort');
  });

  it('bộ lọc select và khoảng ngày phát hành động filter', async () => {
    const spy = vi.fn();
    render(<Harness onAction={spy} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Trạng thái' }));
    await userEvent.click(screen.getByRole('option', { name: 'Hoạt động' }));
    expect(spy).toHaveBeenLastCalledWith({ type: 'filter', key: 'status', value: 'Active' });
    // Một ô khoảng ngày: bấm vào ô mở lịch, gõ Từ/Đến rồi Áp dụng.
    await userEvent.click(screen.getByRole('button', { name: /^Ngày tạo: chưa chọn/ }));
    fireEvent.change(screen.getByLabelText('Từ ngày'), { target: { value: '01/01/2026' } });
    fireEvent.blur(screen.getByLabelText('Từ ngày'));
    fireEvent.change(screen.getByLabelText('Đến ngày'), { target: { value: '05/01/2026' } });
    fireEvent.blur(screen.getByLabelText('Đến ngày'));
    await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(spy).toHaveBeenLastCalledWith({ type: 'filters', values: { createdFrom: '2026-01-01', createdTo: '2026-01-05' } });
    // Bấm cùng một ngày hai lần là lọc riêng ngày đó.
    await userEvent.click(screen.getByRole('button', { name: /^Ngày tạo: 01\/01\/2026 → 05\/01\/2026/ }));
    await userEvent.click(screen.getAllByRole('button', { name: /^15\// })[0]!);
    await userEvent.click(screen.getAllByRole('button', { name: /^15\// })[0]!);
    await userEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
    const single = spy.mock.calls.at(-1)![0].values;
    expect(single.createdFrom).toBe(single.createdTo);
  });

  it('hiện lỗi kèm nút thử lại', async () => {
    const retry = vi.fn();
    render(
      <DataTable caption="Xe" columns={columns} data={[]} total={0} state={parseTableState({}, cfg)} dispatch={vi.fn()} config={cfg} error={new Error('x')} onRetry={retry} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(retry).toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('trạng thái rỗng', () => {
    render(<DataTable caption="Xe" columns={columns} data={[]} total={0} state={parseTableState({}, cfg)} dispatch={vi.fn()} config={cfg} />);
    expect(screen.getByText('Không có dữ liệu.')).toBeInTheDocument();
    expect(screen.getByText('0–0 / 0')).toBeInTheDocument();
  });
});