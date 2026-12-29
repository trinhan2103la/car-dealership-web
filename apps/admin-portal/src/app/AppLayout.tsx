import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu as MenuIcon,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@car-dealership/ui/components/button';
import { cn } from '@car-dealership/ui/lib/utils';
import { api, withQuery } from '@/lib/api/client';
import type { Paged } from '@/lib/api/hooks';
import { menuItemForPath, visibleMenu } from './menu';

const PUBLIC_SITE = import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined;
const COLLAPSE_KEY = 'admin.sideCollapsed';

export function AppLayout({
  email,
  roles = [],
  permissions,
  onLogout,
  loggingOut,
  children,
}: {
  email: string;
  roles?: readonly string[];
  permissions: readonly string[];
  onLogout: () => void;
  loggingOut?: boolean;
  children?: ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === '1',
  );
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [pathname]);
  useEffect(
    () => localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'),
    [collapsed],
  );

  const items = visibleMenu(permissions);
  const current = menuItemForPath(pathname);
  const initials = email.slice(0, 2).toUpperCase();
  const roleLabel = roles.join(', ') || 'Quản trị viên';
  const hasLeadsBadge = items.some((i) => i.badge === 'newLeads');
  const newLeads = useQuery({
    queryKey: ['leads', 'new-count'],
    queryFn: ({ signal }) =>
      api.get<Paged<unknown>>(
        withQuery('/api/admin/leads', { page: 1, pageSize: 1, status: 'New' }),
        signal,
      ),
    enabled: hasLeadsBadge,
    staleTime: 60_000,
    retry: false,
  });
  const newLeadCount = newLeads.data?.totalCount ?? 0;
  let lastGroup: string | undefined;

  return (
    <div
      className="min-h-svh bg-background"
      style={{ '--side': collapsed ? '72px' : '248px' } as React.CSSProperties}
    >
      {drawer && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/45 md:hidden"
          onClick={() => setDrawer(false)}
          aria-hidden
        />
      )}
      <aside
        id="side"
        aria-label="Điều hướng quản trị"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col gap-1 overflow-y-auto bg-(--navy) p-2.5 pt-3.5 text-slate-300 transition-transform md:w-[var(--side)] md:translate-x-0',
          drawer ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <Link
          to="/"
          className={cn(
            'flex items-center gap-2.5 px-2 pb-3.5 pt-1.5 font-extrabold text-white',
            collapsed && 'md:justify-center md:px-0',
          )}
        >
          <span className="grid size-8 flex-none place-items-center rounded-[9px] bg-primary">
            <CarGlyph />
          </span>
          <b className={cn('text-base', collapsed && 'md:hidden')}>
            Dealer Admin
          </b>
        </Link>
        <nav aria-label="Menu chính" className="flex flex-col gap-0.5">
          {items.map((item) => {
            const showGroup = item.group && item.group !== lastGroup;
            lastGroup = item.group ?? lastGroup;
            const Icon = item.icon;
            return (
              <div key={item.to} className="contents">
                {showGroup && (
                  <div
                    className={cn(
                      'px-2.5 pb-1.5 pt-3.5 text-[11px] font-bold uppercase tracking-[.08em] text-slate-500',
                      collapsed && 'md:hidden',
                    )}
                  >
                    {item.group}
                  </div>
                )}
                <Link
                  to={item.to}
                  title={item.label}
                  activeOptions={{ exact: item.to === '/' }}
                  className={cn(
                    'flex min-h-10 items-center gap-3 rounded-[9px] px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[.07] hover:text-white aria-[current=page]:bg-primary aria-[current=page]:font-semibold aria-[current=page]:text-white',
                    collapsed && 'md:justify-center md:p-2.5',
                  )}
                >
                  <Icon className="size-5 flex-none" aria-hidden />
                  <span className={cn('flex-1', collapsed && 'md:sr-only')}>
                    {item.label}
                  </span>
                  {item.badge === 'newLeads' && newLeadCount > 0 && (
                    <span
                      className={cn(
                        'grid min-w-5 place-items-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold leading-5 text-white',
                        collapsed && 'md:hidden',
                      )}
                      aria-label={`${newLeadCount} lead mới`}
                    >
                      {newLeadCount > 99 ? '99+' : newLeadCount}
                    </span>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="flex-1" />
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-[10px] bg-white/[.06] p-2.5 text-white',
            collapsed && 'md:justify-center md:px-0',
          )}
        >
          <span className="grid size-[34px] flex-none place-items-center rounded-full bg-blue-500 text-[13px] font-bold">
            {initials}
          </span>
          <span className={cn('min-w-0', collapsed && 'md:hidden')}>
            <b className="block truncate text-[13px]" title={email}>
              {email}
            </b>
            <small className="block truncate text-xs leading-tight text-slate-400">
              {roleLabel}
            </small>
          </span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col transition-[padding] md:pl-[var(--side)]">
        <header className="sticky top-0 z-30 flex h-[60px] items-center gap-3 border-b bg-card px-4 md:px-6">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Đóng/mở thanh bên"
            aria-controls="side"
            aria-expanded={drawer || !collapsed}
            onClick={() =>
              window.matchMedia('(min-width: 768px)').matches
                ? setCollapsed((c) => !c)
                : setDrawer((d) => !d)
            }
          >
            <MenuIcon className="size-5" />
          </Button>
          <div className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            {current?.group && (
              <>
                <span className="hidden sm:inline">{current.group}</span>
                <ChevronRight className="hidden size-4 sm:inline" aria-hidden />
              </>
            )}
            <b className="truncate text-foreground">
              {current?.label ?? (pathname === '/' ? 'Trang chủ' : 'Quản trị')}
            </b>
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            <span
              className="hidden items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[13px] text-amber-900 sm:inline-flex"
              title="Vai trò đang dùng để hiển thị menu và quyền"
            >
              <ShieldCheck className="size-4" aria-hidden />
              <b>{roleLabel}</b>
            </span>
            {PUBLIC_SITE && (
              <Button asChild variant="outline" size="sm">
                <a href={PUBLIC_SITE} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" aria-hidden />
                  <span className="hidden sm:inline">Xem website</span>
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onLogout}
              disabled={loggingOut}
              aria-label="Đăng xuất"
            >
              <LogOut className="size-4" aria-hidden />
              <span className="hidden sm:inline">
                {loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
              </span>
            </Button>
          </div>
        </header>
        <main className="grid w-full min-w-0 content-start gap-5 p-4 md:p-6">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}

function CarGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[18px] fill-none stroke-white stroke-[1.75]"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M19 17h2v-4l-2-5H5l-2 5v4h2" />
      <circle cx="7.5" cy="17" r="1.8" />
      <circle cx="16.5" cy="17" r="1.8" />
      <path d="M5 12h14" />
    </svg>
  );
}
