import { act, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { COLD_START_LIMIT_MS, ColdStartGate } from '@/components/layout/cold-start-gate';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe('ColdStartGate', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('59 giây vẫn đang tải, 60 giây hiện thông báo không khả dụng kèm "Thử lại"', () => {
    render(<ColdStartGate />);
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải');
    act(() => {
      vi.advanceTimersByTime(COLD_START_LIMIT_MS - 1000);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Dịch vụ tạm thời không khả dụng');
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  });
});