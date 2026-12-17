import { QueryProvider } from '@/components/providers/query-provider';

/** Danh sách xe lọc/phân trang ở client bằng TanStack Query (xem `components/cars/car-list-browser.tsx`). */
export default function CarListLayout({ children }: LayoutProps<'/xe'>) {
  return <QueryProvider>{children}</QueryProvider>;
}