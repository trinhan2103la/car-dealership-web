import { PageHeader } from '@/components/PageHeader';
import { Button } from '@car-dealership/ui/components/button';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/DataTable';
import type { TableConfig } from '@/components/data-table/tableState';
import { useTableState } from '@/components/data-table/useTableState';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { notifyError, notifySuccess } from '@/components/feedback/toast';
import { api } from '@/lib/api/client';
import { usePagedList } from '@/lib/api/hooks';
import { meQueryOptions } from '@/lib/auth';
import { StatusBadge } from '../catalog/StatusBadge';
import { UserFormDialog, userErrorMessage } from './UserFormDialog';
import { ROLES, ROLE_LABELS, type AdminUser } from './types';

export const USER_TABLE: TableConfig = {
  sortable: [],
  filters: [
    { key: 'isActive', label: 'Trạng thái', type: 'select', options: [{ value: 'true', label: 'Hoạt động' }, { value: 'false', label: 'Đã vô hiệu hóa' }] },
    { key: 'role', label: 'Role', type: 'select', options: ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] })) },
  ],
};

export function UsersPage() {
  const { data: me } = useSuspenseQuery(meQueryOptions);
  const [state, dispatch] = useTableState(USER_TABLE);
  const list = usePagedList<AdminUser>('users', '/api/admin/users', state);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminUser | 'new' | null>(null);
  const [toggling, setToggling] = useState<AdminUser | null>(null);

  const toggle = useMutation({
    mutationFn: (u: AdminUser) => api.post(`/api/admin/users/${u.id}/${u.isActive ? 'deactivate' : 'activate'}`),
    onSuccess: (_d, u) => notifySuccess(u.isActive ? 'Đã vô hiệu hóa người dùng.' : 'Đã kích hoạt người dùng.'),
    onError: (error) => notifyError(error, userErrorMessage(error)),
    onSettled: () => { setToggling(null); void queryClient.invalidateQueries({ queryKey: ['users'] }); },
  });

  const columns = useMemo<ColumnDef<AdminUser>[]>(() => [
    { id: 'email', header: 'Email', cell: ({ row }) => <span>{row.original.email}{row.original.id === me.user.userId && <span className="ml-2 text-xs text-muted-foreground">(bạn)</span>}</span> },
    { id: 'roles', header: 'Role', cell: ({ row }) => row.original.roles.map((r) => ROLE_LABELS[r as keyof typeof ROLE_LABELS] ?? r).join(', ') },
    { id: 'status', header: 'Trạng thái', cell: ({ row }) => <StatusBadge status={row.original.isActive ? 'Active' : 'Inactive'} /> },
    {
      id: 'actions', header: () => <span className="sr-only">Thao tác</span>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(row.original)}>Sửa quyền</Button>
          <Button size="sm" variant="outline" onClick={() => setToggling(row.original)}>
            {row.original.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
          </Button>
        </div>
      ),
    },
  ], [me.user.userId]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Người dùng"
        description="Tài khoản quản trị, Role và showroom được phép truy cập."
        actions={
          <Button onClick={() => setEditing('new')}>Thêm người dùng</Button>
        }
      />
      <DataTable
        caption="Danh sách người dùng quản trị" columns={columns} data={list.data?.items ?? []} total={list.data?.totalCount ?? 0}
        state={state} dispatch={dispatch} config={USER_TABLE} isLoading={list.isPending} error={list.error}
        onRetry={() => void list.refetch()} searchLabel="Tìm theo email" getRowId={(u) => u.id}
      />
      <UserFormDialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} user={editing && editing !== 'new' ? editing : undefined} />
      <ConfirmDialog
        open={toggling !== null} onOpenChange={(o) => !o && setToggling(null)}
        title={toggling?.isActive ? 'Vô hiệu hóa người dùng' : 'Kích hoạt người dùng'} entityName={toggling?.email ?? ''}
        consequence={toggling?.isActive ? 'Người dùng bị đăng xuất khỏi mọi phiên và không đăng nhập được nữa. Hệ thống phải còn ít nhất một SuperAdmin hoạt động.' : 'Người dùng có thể đăng nhập lại.'}
        confirmLabel={toggling?.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'} destructive={toggling?.isActive}
        pending={toggle.isPending} onConfirm={() => toggling && toggle.mutate(toggling)}
      />
    </div>
  );
}