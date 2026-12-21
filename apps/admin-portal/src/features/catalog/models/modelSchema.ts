import { z } from 'zod';
import { LIMITS } from '@/lib/limits';
import { slugError } from '@/lib/slug';

export const modelSchema = z.object({
  brandId: z.string().min(1, 'Chọn hãng xe.'),
  name: z.string().trim().min(1, 'Nhập tên mẫu xe.').max(LIMITS.nameMax, `Tên dài tối đa ${LIMITS.nameMax} ký tự.`),
  slug: z.string().superRefine((v, ctx) => {
    const err = slugError(v);
    if (err) ctx.addIssue({ code: 'custom', message: err });
  }),
  description: z.string().max(LIMITS.descriptionMax, `Mô tả dài tối đa ${LIMITS.descriptionMax} ký tự.`),
  isFeatured: z.boolean(),
  displayOrder: z
    .number({ error: 'Nhập số nguyên.' })
    .int('Nhập số nguyên.')
    .min(LIMITS.displayOrderMin, `Từ ${LIMITS.displayOrderMin} đến ${LIMITS.displayOrderMax}.`)
    .max(LIMITS.displayOrderMax, `Từ ${LIMITS.displayOrderMin} đến ${LIMITS.displayOrderMax}.`),
});

export type ModelFormValues = z.infer<typeof modelSchema>;