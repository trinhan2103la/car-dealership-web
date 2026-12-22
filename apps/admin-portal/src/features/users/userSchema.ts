import { z } from 'zod';
import { ROLES } from './types';

const roles = z.array(z.enum(ROLES)).min(1, 'Chọn ít nhất một Role.');

const base = {
  roles,
  showroomIds: z.array(z.string()),
};

/** Showroom_Scope chỉ áp dụng cho SalesStaff và cần ≥ 1 Showroom; không có SalesStaff thì không gán scope. */
function scopeRule(v: { roles: string[]; showroomIds: string[] }, ctx: z.RefinementCtx) {
  if (v.roles.includes('SalesStaff') && v.showroomIds.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['showroomIds'], message: 'Chọn ít nhất một showroom cho nhân viên bán hàng.' });
  }
}

export const createUserSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, 'Nhập email.')
      .max(254, 'Email tối đa 254 ký tự.')
      .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Email không hợp lệ.'),
    password: z
      .string()
      .min(12, 'Mật khẩu dài từ 12 đến 128 ký tự.')
      .max(128, 'Mật khẩu dài từ 12 đến 128 ký tự.'),
    ...base,
  })
  .superRefine(scopeRule);

export const editRolesSchema = z.object(base).superRefine(scopeRule);

export type CreateUserValues = z.infer<typeof createUserSchema>;
export type EditRolesValues = z.infer<typeof editRolesSchema>;