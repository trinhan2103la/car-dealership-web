import { Button } from '@car-dealership/ui/components/button';
import { Link, Outlet } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { visibleMenu } from './menu';

/**
 * Khung chung của các màn đã đăng nhập: sidebar (ẩn dưới 768 px, thay bằng thanh menu ngang), header, vùng nội dung.
 * `min-w-0` + `overflow-x-auto` ở `main` giữ bảng rộng cuộn trong vùng nội dung, không làm cả trang cuộn ngang.
 */
export function AppLayout({
  email,
  permissions,
  onLogout,
  loggingOut,
  children,
}: {
  email: string;
  permissions: readonly string[];
  onLogout: () => void;
  loggingOut?: boolean;
  children?: ReactNode;
}) {
  const items = visibleMenu(permissions);
  const nav = items.map((item) => (
    <Link
      key={item.to}
      to={item.to}
      className="rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground"
      activeOptions={{ exact: item.to === '/' }}
    >
      {item.label}
    </Link>
  ));
  return (
    <div className="grid min-h-svh grid-cols-1 grid-rows-[auto_1fr] md:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="hidden border-r bg-card md:row-span-2 md:block">
        <div className="flex h-14 items-center px-4 font-semibold">
          Car Dealership
        </div>
        <nav aria-label="Menu chính" className="flex flex-col gap-1 p-2">
          {nav}
        </nav>
      </aside>
      <header className="flex h-14 items-center justify-between gap-4 border-b px-4">
        <nav
          aria-label="Menu chính (thu gọn)"
          className="flex min-w-0 gap-1 overflow-x-auto md:hidden"
        >
          {nav}
        </nav>
        <span className="ml-auto truncate text-sm text-muted-foreground">
          {email}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={onLogout}
          disabled={loggingOut}
        >
          {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
        </Button>
      </header>
      <main className="min-w-0 overflow-x-auto p-4 md:p-6">
        {children ?? <Outlet />}
      </main>
    </div>
  );
}