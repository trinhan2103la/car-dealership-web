import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ActiveChips, buildChips } from '@/components/cars/active-chips';
import { FilterPanel, SortSelect } from '@/components/cars/filters';
import { EmptyState, ErrorState, PageOutOfRange } from '@/components/cars/list-states';
import { Pagination, pageWindow } from '@/components/cars/pagination';
import { parseFilters } from '@/lib/filters-url';

const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh }) }));

beforeEach(() => {
  replace.mockClear();
  refresh.mockClear();
});

describe('trạng thái danh sách', () => {
  it('rỗng có bộ lọc: nút "Xóa bộ lọc" dẫn về /xe (xóa toàn bộ query string)', () => {
    render(<EmptyState hasFilters />);
    expect(screen.getByRole('link', { name: 'Xóa bộ lọc' })).toHaveAttribute('href', '/xe');
  });

  it('rỗng không có bộ lọc: không có nút xóa', () => {
    render(<EmptyState hasFilters={false} />);
    expect(screen.queryByRole('link', { name: 'Xóa bộ lọc' })).not.toBeInTheDocument();
  });

  it('lỗi kết nối: "Thử lại" gọi refresh; tham số không hợp lệ: "Đặt lại bộ lọc"', () => {
    const { unmount } = render(<ErrorState kind="error" />);
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refresh).toHaveBeenCalledTimes(1);
    unmount();
    render(<ErrorState kind="invalid" />);
    expect(screen.getByRole('link', { name: 'Đặt lại bộ lọc' })).toHaveAttribute('href', '/xe');
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });

  it('trang vượt tổng số trang: link về trang 1 giữ nguyên bộ lọc', () => {
    render(<PageOutOfRange state={parseFilters({ brand: 'honda', page: '9' })} totalPages={2} />);
    expect(screen.getByRole('link', { name: 'Về trang 1' })).toHaveAttribute('href', '/xe?brand=honda');
  });
});

describe('Pagination', () => {
  it('dãy trang gọn với dấu …', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10]);
  });

  it('không hiện khi chỉ có 1 trang; link giữ bộ lọc và đánh dấu trang hiện tại', () => {
    const { container, rerender } = render(<Pagination state={parseFilters({})} totalPages={1} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Pagination state={parseFilters({ q: 'vios', page: '2' })} totalPages={3} />);
    expect(screen.getByText('2')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Trang 3' })).toHaveAttribute('href', '/xe?q=vios&page=3');
    expect(screen.getByRole('link', { name: 'Trang trước' })).toHaveAttribute('href', '/xe?q=vios');
  });
});

describe('chip bộ lọc', () => {
  it('mỗi chip là link bỏ đúng một tiêu chí; có "Xóa tất cả"', () => {
    const state = parseFilters({ brand: ['honda', 'toyota'], body: 'SUV', page: '3' });
    render(<ActiveChips state={state} brandNames={{ honda: 'Honda', toyota: 'Toyota' }} />);
    expect(screen.getByRole('link', { name: /Bỏ lọc Honda/ })).toHaveAttribute('href', '/xe?brand=toyota&body=SUV');
    expect(screen.getByRole('link', { name: 'Xóa tất cả' })).toHaveAttribute('href', '/xe');
    expect(buildChips(parseFilters({}), {})).toEqual([]);
  });
});

describe('FilterPanel / SortSelect: đổi bộ lọc cập nhật URL và về trang 1', () => {
  it('tick thương hiệu → router.replace với page bị xóa', () => {
    render(<FilterPanel brands={[{ slug: 'honda', name: 'Honda' }]} state={parseFilters({ page: '4' })} idPrefix="t" />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Honda' }));
    expect(replace).toHaveBeenCalledWith('/xe?brand=honda', { scroll: false });
  });

  it('chọn số chỗ và nhập giá', () => {
    render(<FilterPanel brands={[]} state={parseFilters({})} idPrefix="t" />);
    fireEvent.click(screen.getByRole('button', { name: '7 chỗ' }));
    expect(replace).toHaveBeenLastCalledWith('/xe?seats=7', { scroll: false });
    const min = screen.getByLabelText('Giá từ');
    fireEvent.change(min, { target: { value: '500.000.000' } });
    fireEvent.blur(min);
    expect(replace).toHaveBeenLastCalledWith('/xe?min=500000000', { scroll: false });
  });

  it('mọi ô lọc đều có nhãn truy cập được', () => {
    render(<FilterPanel brands={[{ slug: 'honda', name: 'Honda' }]} state={parseFilters({})} idPrefix="t" />);
    expect(screen.getByRole('group', { name: 'Thương hiệu' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Giá tham khảo (₫)' })).toBeInTheDocument();
  });

  it('đổi sắp xếp → URL có sort', () => {
    render(<SortSelect state={parseFilters({ page: '2' })} />);
    fireEvent.change(screen.getByLabelText('Sắp xếp'), { target: { value: 'price_asc' } });
    expect(replace).toHaveBeenCalledWith('/xe?sort=price_asc', { scroll: false });
  });
});