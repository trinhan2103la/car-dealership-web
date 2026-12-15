import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import NotFound from '@/app/not-found';

// not-found gắn SiteChrome (async Server Component gọi BFF): thay khung bằng bản trần để test nội dung 404.
vi.mock('@/components/layout/site-chrome', () => ({
  SiteChrome: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

describe('not-found', () => {
  it('có tiêu đề và link về danh sách xe', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem danh sách xe' })).toHaveAttribute('href', '/xe');
  });
});
