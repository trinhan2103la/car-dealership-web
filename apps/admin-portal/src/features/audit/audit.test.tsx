import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { parseTableState } from '@/components/data-table/tableState';
import { api } from '@/lib/api/client';
import { AUDIT_TABLE, AuditPage, ChangesTable, auditQueryPath } from './AuditPage';
import { formatOccurredAt } from './auditFormat';

vi.mock('@/lib/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/client')>('@/lib/api/client');
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } };
});
vi.mock('@/components/data-table/useTableState', async () => {
  const { parseTableState, reduceTableState } = await import('@/components/data-table/tableState');
  return { useTableState: (cfg: never) => [parseTableState({}, cfg), vi.fn(), reduceTableState] };
});

describe('cấu hình bảng Audit_Log', () => {
  it('mặc định 50, tối đa 100', () => {
    expect(parseTableState({}, AUDIT_TABLE).pageSize).toBe(50);
    expect(parseTableState({ pageSize: '100' }, AUDIT_TABLE).pageSize).toBe(100);
    expect(parseTableState({ pageSize: '200' }, AUDIT_TABLE).pageSize).toBe(50);
  });
  it('actorId sai định dạng GUID bị bỏ; entityType/action ngoài danh sách bị bỏ', () => {
    expect(parseTableState({ actorId: 'abc', entityType: 'Hack', action: 'Nuke' }, AUDIT_TABLE).filters).toEqual({});
    const id = '3a24dae8-7470-e39f-668f-b851ada88e32';
    expect(parseTableState({ actorId: id, entityType: 'Brand', entityId: 'b-1', action: 'Update' }, AUDIT_TABLE).filters)
      .toEqual({ actorId: id, entityType: 'Brand', entityId: 'b-1', action: 'Update' });
  });
});

describe('auditQueryPath', () => {
  it('đổi hai biên ngày Asia/Ho_Chi_Minh sang UTC, gồm cả ngày cuối, và kết hợp mọi lọc', () => {
    const state = parseTableState({ entityType: 'Brand', action: 'Update', timeFrom: '2026-01-01', timeTo: '2026-01-31', page: '2' }, AUDIT_TABLE);
    const url = new URL(auditQueryPath(state), 'http://x');
    expect(url.pathname).toBe('/api/admin/audit-logs');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      page: '2', pageSize: '50', entityType: 'Brand', action: 'Update',
      from: '2025-12-31T17:00:00.000Z', to: '2026-01-31T16:59:59.999Z',
    });
  });
});

describe('formatOccurredAt', () => {
  it('hiển thị theo GMT+7 dù server trả thiếu Z', () => {
    expect(formatOccurredAt('2026-01-01T17:30:00Z')).toContain('00:30:00');
    expect(formatOccurredAt('2026-01-01T17:30:00')).toContain('00:30:00');
    expect(formatOccurredAt('2026-01-01T17:30:00Z')).toContain('02/01/2026');
  });
  it('chuỗi lạ giữ nguyên', () => expect(formatOccurredAt('abc')).toBe('abc'));
});

describe('ChangesTable', () => {
  it('trường nhạy cảm chỉ hiện tên, không có giá trị', () => {
    render(<ChangesTable changes={[
      { field: 'name', before: 'A', after: 'B', sensitive: false },
      { field: 'password', sensitive: true },
    ]} />);
    expect(screen.getByText('password')).toBeInTheDocument();
    expect(screen.getByText(/chỉ ghi nhận có thay đổi/)).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });
  it('rỗng', () => {
    render(<ChangesTable changes={[]} />);
    expect(screen.getByText('Không có thay đổi chi tiết.')).toBeInTheDocument();
  });
});

describe('AuditPage', () => {
  it('chỉ đọc: không có nút sửa/xóa, gọi đúng endpoint', async () => {
    vi.mocked(api.get).mockResolvedValue({
      totalCount: 1,
      items: [{ id: '1', occurredAt: '2026-01-01T00:00:00Z', actorEmail: 'a@b.c', action: 'Update', entityType: 'Brand', entityId: 'b1', correlationId: 'c', changes: [] }],
    });
    render(<QueryClientProvider client={new QueryClient()}><AuditPage /></QueryClientProvider>);
    expect(await screen.findByText('a@b.c')).toBeInTheDocument();
    expect(vi.mocked(api.get).mock.calls[0]![0]).toMatch(/^\/api\/admin\/audit-logs\?/);
    expect(screen.queryByRole('button', { name: /sửa|xóa|hoàn tác/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xem thay đổi' })).toBeInTheDocument();
  });
});