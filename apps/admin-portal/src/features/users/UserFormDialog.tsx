import { Button } from '@car-dealership/ui/components/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@car-dealership/ui/components/sheet';
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@car-dealership/ui/components/form';
import { Input } from '@car-dealership/ui/components/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { SubmitButton } from '@/components/feedback/SubmitButton';
import { notifySuccess } from '@/components/feedback/toast';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api/client';
import { applyFieldErrors } from '@/lib/form/applyFieldErrors';
import type { Paged } from '@/lib/api/hooks';
import { createUserSchema, editRolesSchema, type CreateUserValues } from './userSchema';
import { ROLES, ROLE_LABELS, type AdminUser } from './types';
import { Spinner } from '@/components/feedback/loading';

interface ShowroomOption {
  id: string;
  name: string;
  status: string;
}

/** Thông báo rõ cho lỗi "SuperAdmin cuối cùng" (422) thay vì tiêu đề chung. */
export function userErrorMessage(error: unknown): string | undefined {
  if (error instanceof ApiError && error.status === 422 && /LastSuperAdmin/i.test(error.problem.code ?? '')) {
    return 'Không thể thực hiện: hệ thống phải còn ít nhất một SuperAdmin đang hoạt động.';
  }
  return undefined;
}

const EMPTY: CreateUserValues = { email: '', password: '', roles: [], showroomIds: [] };

/** Tạo user (user = undefined) hoặc sửa Role + Showroom_Scope của user có sẵn. */
export function UserFormDialog({
  open, onOpenChange, user,
}: { open: boolean; onOpenChange: (open: boolean) => void; user?: AdminUser }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string>();
  const editing = !!user;
  const form = useForm<CreateUserValues>({
    resolver: zodResolver(editing ? (editRolesSchema as unknown as typeof createUserSchema) : createUserSchema),
    defaultValues: EMPTY,
  });
  const roles = form.watch('roles');
  const needsScope = roles.includes('SalesStaff');

  const showrooms = useQuery({
    queryKey: ['showrooms', 'options'],
    queryFn: ({ signal }) => api.get<Paged<ShowroomOption>>('/api/admin/showrooms?pageSize=100&status=Active', signal),
    enabled: open,
  });
  const scope = useQuery({
    queryKey: ['users', user?.id, 'showrooms'],
    queryFn: ({ signal }) => api.get<{ showroomIds: string[] }>(`/api/admin/users/${user!.id}/showrooms`, signal),
    enabled: open && editing && !!user?.roles.includes('SalesStaff'),
  });

  useEffect(() => {
    if (!open) return;
    setFormError(undefined);
    form.reset(user ? { ...EMPTY, roles: user.roles as CreateUserValues['roles'] } : EMPTY);
  }, [open, user, form]);
  useEffect(() => {
    if (open && scope.data) form.setValue('showroomIds', scope.data.showroomIds);
  }, [open, scope.data, form]);

  const mutation = useMutation({
    mutationFn: async (v: CreateUserValues) => {
      let id = user?.id;
      if (user) {
        await api.put(`/api/admin/users/${user.id}/roles`, { roles: v.roles, concurrencyStamp: user.concurrencyStamp });
      } else {
        const created = await api.post<AdminUser>('/api/admin/users', { email: v.email, password: v.password, roles: v.roles });
        id = created.id;
      }
      // Scope chỉ gán sau khi user/Role đã lưu (Core kiểm user có Role SalesStaff).
      if (v.roles.includes('SalesStaff')) await api.put(`/api/admin/users/${id}/showrooms`, { showroomIds: v.showroomIds });
    },
    onSuccess: () => {
      notifySuccess(editing ? 'Đã lưu người dùng.' : 'Đã tạo người dùng.');
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      onOpenChange(false);
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setFormError(userErrorMessage(error) ?? applyFieldErrors(error, form.setError, ['email', 'password', 'roles', 'showroomIds']));
    },
  });

  const toggle = (list: string[], value: string, on: boolean) => (on ? [...new Set([...list, value])] : list.filter((x) => x !== value));

  return (
    <Sheet open={open} onOpenChange={(o) => !mutation.isPending && onOpenChange(o)}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-[560px]">
        <SheetHeader className="border-b p-5">
          <SheetTitle>{editing ? `Sửa quyền: ${user.email}` : 'Thêm người dùng'}</SheetTitle>
          <SheetDescription>Mật khẩu 12–128 ký tự. Showroom chỉ áp dụng cho Role nhân viên bán hàng.</SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="flex flex-col gap-[18px] p-5">
            {!editing && (
              <>
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" autoComplete="off" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mật khẩu</FormLabel>
                    <FormControl><Input type="password" autoComplete="new-password" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </>
            )}
            <FormField control={form.control} name="roles" render={() => (
              <FormItem>
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-sm font-medium">Role</legend>
                  {ROLES.map((r) => (
                    <label key={r} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox" className="size-4" checked={roles.includes(r)}
                        onChange={(e) => form.setValue('roles', toggle(roles, r, e.target.checked) as CreateUserValues['roles'], { shouldDirty: true, shouldValidate: form.formState.isSubmitted })}
                      />
                      {ROLE_LABELS[r]} <span className="text-muted-foreground">({r})</span>
                    </label>
                  ))}
                </fieldset>
                <FormMessage />
              </FormItem>
            )} />
            {needsScope && (
              <FormField control={form.control} name="showroomIds" render={({ field }) => (
                <FormItem>
                  <fieldset className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-md border p-3">
                    <legend className="px-1 text-sm font-medium">Showroom được phép truy cập</legend>
                    {(showrooms.data?.items ?? []).map((s) => (
                      <label key={s.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox" className="size-4" checked={field.value.includes(s.id)}
                          onChange={(e) => field.onChange(toggle(field.value, s.id, e.target.checked))}
                        />
                        {s.name}
                      </label>
                    ))}
                    {showrooms.isPending && (<span className="flex items-center gap-2 text-sm text-muted-foreground"><Spinner /> Đang tải showroom</span>)}
                  </fieldset>
                  <FormMessage />
                </FormItem>
              )} />
            )}
            <div role="alert" aria-live="polite" className="min-h-5 text-sm text-destructive">{formError}</div>
            <SheetFooter className="flex-row justify-end gap-2 border-t px-0 pb-0 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>Hủy</Button>
              <SubmitButton pending={mutation.isPending}>Lưu</SubmitButton>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}