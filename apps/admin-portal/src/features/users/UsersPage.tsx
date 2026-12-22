import { Button } from '@car-dealership/ui/components/button';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Lock, LockOpen, Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import type { TableConfig } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { notifyError, notifySuccess } from '@/components/feedback/toast';
import { PageHeader } from '@/components/PageHeader';
import { api } from '@/lib/api/client';
import { usePagedList } from '@/lib/api/hooks';
import { meQueryOptions } from '@/lib/auth';
import { StatusBadge } from '../catalog/StatusBadge';
import { RoleMatrixPage } from './RoleMatrixPage';
import { UserFormDialog, userErrorMessage } from './UserFormDialog';
import { ROLES, ROLE_LABELS, type AdminUser } from './types';

export const USER_TABLE: TableConfig = {
  sortable: [],
  filters: [
    {
      key: 'role',
      label: 'Vai trò',
      type: 'select',
      options: ROLES.map((r) => ({ value: r, label: r })),
    },
    {
      key: 'isActive',
      label: 'Trạng thái',
      type: 'select',
      options: [
        { value: 'true', label: 'Hoạt động' },
        { value: 'false', label: 'Ngưng' },
      ],
    },
  ],
};

type Tab = 'users' | 'matrix';

/** Người dùng & phân quyền (theo thiết kế: hai tab "Người dùng" và "Ma trận quyền (chỉ đọc)"). */
export function UsersPage({ initialTab = 'users' }: { initialTab?: Tab }) {
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [state, dispatch] = useTableState(USER_TABLE);
  const list = usePagedList<AdminUser>('users', '/api/admin/users', state);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminUser | 'new' | null>(null);
  const [toggling, setToggling] = useState<AdminUser | null>(null);

  const toggle = useMutation({
    mutationFn: (u: AdminUser) =>
      api.post(
        `/api/admin/users/${u.id}/${u.isActive ? 'deactivate' : 'activate'}`,
      ),
    onSuccess: (_d, u) =>
      notifySuccess(
        u.isActive ? 'Đã vô hiệu hóa người dùng.' : 'Đã kích hoạt người dùng.',
      ),
    onError: (error) => notifyError(error, userErrorMessage(error)),
    onSettled: () => {
      setToggling(null);
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const columns = useMemo<ColumnDef<AdminUser>[]>(
    () => [
      {
        id: 'email',
        header: 'Người dùng',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span className="grid size-[34px] flex-none place-items-center rounded-full bg-blue-100 text-[13px] font-bold text-blue-700">
              {row.original.email.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <b className="block truncate font-semibold">
                {row.original.email}
                {row.original.id === me.user.userId && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    (bạn)
                  </span>
                )}
              </b>
            </div>
          </div>
        ),
      },
      {
        id: 'roles',
        header: 'Vai trò',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.roles.map((r) => (
              <span
                key={r}
                title={ROLE_LABELS[r as keyof typeof ROLE_LABELS]}
                className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold leading-5 text-violet-700"
              >
                {r}
              </span>
            ))}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        cell: ({ row }) => (
          <StatusBadge status={row.original.isActive ? 'Active' : 'Inactive'} />
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Thao tác</span>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-0.5">
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={`Sửa quyền ${row.original.email}`}
              title="Sửa"
              onClick={() => setEditing(row.original)}
            >
              <Pencil className="size-4" aria-hidden />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={`${row.original.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'} ${row.original.email}`}
              title={row.original.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
              onClick={() => setToggling(row.original)}
            >
              {row.original.isActive ? (
                <Lock className="size-4" aria-hidden />
              ) : (
                <LockOpen className="size-4" aria-hidden />
              )}
            </Button>
          </div>
        ),
      },
    ],
    [me.user.userId],
  );

  return (
    <>
      <PageHeader
        title="Người dùng & phân quyền"
        description="4 vai trò cố định × 9 permission. Luôn còn ít nhất một SuperAdmin hoạt động."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden /> Thêm người dùng
          </Button>
        }
      />
      <div
        role="tablist"
        aria-label="Người dùng và phân quyền"
        className="flex gap-1 border-b"
      >
        {(
          [
            ['users', 'Người dùng'],
            ['matrix', 'Ma trận quyền (chỉ đọc)'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="-mb-px whitespace-nowrap border-b-2 border-transparent px-3.5 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground aria-selected:border-primary aria-selected:text-primary"
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'users' ? (
        <DataTable
          caption="Danh sách người dùng quản trị"
          columns={columns}
          data={list.data?.items ?? []}
          total={list.data?.totalCount ?? 0}
          state={state}
          dispatch={dispatch}
          config={USER_TABLE}
          isLoading={list.isPending}
          error={list.error}
          onRetry={() => void list.refetch()}
          searchLabel="Tìm theo email…"
          getRowId={(u) => u.id}
        />
      ) : (
        <RoleMatrixPage />
      )}
      <UserFormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        user={editing && editing !== 'new' ? editing : undefined}
      />
      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(o) => !o && setToggling(null)}
        title={
          toggling?.isActive ? 'Vô hiệu hóa người dùng' : 'Kích hoạt người dùng'
        }
        entityName={toggling?.email ?? ''}
        consequence={
          toggling?.isActive
            ? 'Người dùng bị đăng xuất khỏi mọi phiên và không đăng nhập được nữa. Hệ thống phải còn ít nhất một SuperAdmin hoạt động.'
            : 'Người dùng có thể đăng nhập lại.'
        }
        confirmLabel={toggling?.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
        destructive={toggling?.isActive}
        pending={toggle.isPending}
        onConfirm={() => toggling && toggle.mutate(toggling)}
      />
    </>
  );
}
