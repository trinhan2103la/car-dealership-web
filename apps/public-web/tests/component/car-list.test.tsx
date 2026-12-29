import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ActiveChips, buildChips } from '@/components/cars/active-chips';
import { FilterPanel, SortSelect } from '@/components/cars/filters';
import { EmptyState, ErrorState, PageOutOfRange } from '@/components/cars/list-states';
import { Pagination, pageWindow } from '@/components/cars/pagination';
import { parseFilters, SORT_LABELS } from '@/lib/filters-url';

// Đổi bộ lọc dùng History API (Next đồng bộ useSearchParams, không render lại ở server).
const replace = vi.spyOn(window.history, 'replaceState');
const push = vi.spyOn(window.history, 'pushState');

beforeEach(() => {
  replace.mockClear();
  push.mockClear();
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

  it('lỗi kết nối: "Thử lại" gọi onRetry; tham số không hợp lệ: "Đặt lại bộ lọc"', () => {
    const onRetry = vi.fn();
    const { unmount } = render(<ErrorState kind="error" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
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

  it('bấm trang: đổi URL tại chỗ bằng pushState (Back về trang trước); rê chuột thì prefetch đúng trang', () => {
    const onPrefetch = vi.fn();
    render(<Pagination state={parseFilters({ q: 'vios' })} totalPages={3} onPrefetch={onPrefetch} />);
    const page3 = screen.getByRole('link', { name: 'Trang 3' });
    fireEvent.mouseEnter(page3);
    expect(onPrefetch).toHaveBeenCalledWith(expect.objectContaining({ q: 'vios', page: 3 }));
    fireEvent.click(page3);
    expect(push).toHaveBeenCalledWith(null, '', '/xe?q=vios&page=3');
  });

  it('Ctrl+click giữ hành vi trình duyệt (mở tab mới), không đổi URL tại chỗ', () => {
    render(<Pagination state={parseFilters({})} totalPages={3} />);
    fireEvent.click(screen.getByRole('link', { name: 'Trang 2' }), { ctrlKey: true });
    expect(push).not.toHaveBeenCalled();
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

  it('bấm chip: replaceState sang URL đã bỏ tiêu chí', () => {
    render(<ActiveChips state={parseFilters({ brand: ['honda', 'toyota'] })} brandNames={{ honda: 'Honda' }} />);
    fireEvent.click(screen.getByRole('link', { name: /Bỏ lọc Honda/ }));
    expect(replace).toHaveBeenCalledWith(null, '', '/xe?brand=toyota');
  });
});

describe('FilterPanel / SortSelect: đổi bộ lọc cập nhật URL và về trang 1', () => {
  it('tick thương hiệu → replaceState với page bị xóa', () => {
    render(<FilterPanel brands={[{ slug: 'honda', name: 'Honda' }]} state={parseFilters({ page: '4' })} idPrefix="t" />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Honda' }));
    expect(replace).toHaveBeenCalledWith(null, '', '/xe?brand=honda');
  });

  it('chọn số chỗ và nhập giá', () => {
    render(<FilterPanel brands={[]} state={parseFilters({})} idPrefix="t" />);
    fireEvent.click(screen.getByRole('button', { name: '7 chỗ' }));
    expect(replace).toHaveBeenLastCalledWith(null, '', '/xe?seats=7');
    const min = screen.getByLabelText('Giá từ');
    fireEvent.change(min, { target: { value: '500.000.000' } });
    fireEvent.blur(min);
    expect(replace).toHaveBeenLastCalledWith(null, '', '/xe?min=500000000');
  });

  it('mọi ô lọc đều có nhãn truy cập được', () => {
    render(<FilterPanel brands={[{ slug: 'honda', name: 'Honda' }]} state={parseFilters({})} idPrefix="t" />);
    expect(screen.getByRole('group', { name: 'Thương hiệu' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Giá tham khảo (₫)' })).toBeInTheDocument();
  });

  it('đổi sắp xếp → URL có sort', () => {
    render(<SortSelect state={parseFilters({ page: '2' })} />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Sắp xếp' }));
    fireEvent.click(screen.getByRole('option', { name: SORT_LABELS.price_asc }));
    expect(replace).toHaveBeenCalledWith(null, '', '/xe?sort=price_asc');
  });
});