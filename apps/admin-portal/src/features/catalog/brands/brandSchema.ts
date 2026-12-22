import { z } from 'zod';
import { LIMITS } from '@/lib/limits';
import { slugError } from '@/lib/slug';

export const brandSchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên hãng.').max(LIMITS.nameMax, `Tên dài tối đa ${LIMITS.nameMax} ký tự.`),
  slug: z.string().superRefine((v, ctx) => {
    const err = slugError(v);
    if (err) ctx.addIssue({ code: 'custom', message: err });
  }),
  displayOrder: z
    .number({ error: 'Nhập số nguyên.' })
    .int('Nhập số nguyên.')
    .min(LIMITS.displayOrderMin, `Từ ${LIMITS.displayOrderMin} đến ${LIMITS.displayOrderMax}.`)
    .max(LIMITS.displayOrderMax, `Từ ${LIMITS.displayOrderMin} đến ${LIMITS.displayOrderMax}.`),
  logoKey: z.string().trim().max(LIMITS.logoKeyMax, `Tối đa ${LIMITS.logoKeyMax} ký tự.`),
  active: z.boolean(),
});

export type BrandFormValues = z.infer<typeof brandSchema>;