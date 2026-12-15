import { render, screen } from '@testing-library/react';
import Home from '@/app/page';

describe('skeleton (task 5.1)', () => {
  it('render nút shadcn dùng chung từ @car-dealership/ui', () => {
    render(<Home />);

    const button = screen.getByRole('button', { name: 'Xem danh sách xe' });
    expect(button).toBeInTheDocument();
    // Class của biến thể mặc định shadcn (new-york): chứng tỏ component đến từ packages/ui, không phải <button> trần.
    expect(button.className).toContain('bg-primary');
  });
});
