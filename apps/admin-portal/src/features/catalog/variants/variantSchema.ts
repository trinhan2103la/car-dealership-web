import { z } from 'zod';
import { LIMITS } from '@/lib/limits';

const text = (label: string) =>
  z.string().trim().min(1, `Nhập ${label}.`).max(LIMITS.keySpecTextMax, `Tối đa ${LIMITS.keySpecTextMax} ký tự.`);

export const extraSpecSchema = z.object({
  group: z.string().trim().min(1, 'Nhập nhóm.').max(LIMITS.extraSpecGroupMax, `Tối đa ${LIMITS.extraSpecGroupMax} ký tự.`),
  name: z.string().trim().min(1, 'Nhập tên.').max(LIMITS.extraSpecNameMax, `Tối đa ${LIMITS.extraSpecNameMax} ký tự.`),
  value: z.string().trim().min(1, 'Nhập giá trị.').max(LIMITS.extraSpecValueMax, `Tối đa ${LIMITS.extraSpecValueMax} ký tự.`),
  unit: z.string().trim().max(LIMITS.extraSpecUnitMax, `Tối đa ${LIMITS.extraSpecUnitMax} ký tự.`),
});

/** Đúng một trong hai: giá tham khảo (số nguyên VND) hoặc cờ "giá liên hệ". Giá để dạng chuỗi để phân biệt rỗng/không hợp lệ. */
export const variantSchema = z
  .object({
    name: z.string().trim().min(1, 'Nhập tên phiên bản.').max(LIMITS.nameMax, `Tối đa ${LIMITS.nameMax} ký tự.`),
    contactForPrice: z.boolean(),
    referencePrice: z.string(),
    bodyType: text('kiểu thân xe'),
    fuel: text('nhiên liệu'),
    transmission: text('hộp số'),
    engine: text('động cơ'),
    power: text('công suất'),
    seats: z
      .number({ error: 'Nhập số chỗ ngồi.' })
      .int('Nhập số nguyên.')
      .min(LIMITS.seatsMin, `Từ ${LIMITS.seatsMin} đến ${LIMITS.seatsMax} chỗ.`)
      .max(LIMITS.seatsMax, `Từ ${LIMITS.seatsMin} đến ${LIMITS.seatsMax} chỗ.`),
    extraSpecs: z.array(extraSpecSchema).max(LIMITS.extraSpecMaxCount, `Tối đa ${LIMITS.extraSpecMaxCount} thông số.`),
  })
  .superRefine((v, ctx) => {
    if (v.contactForPrice) {
      if (v.referencePrice.trim() !== '')
        ctx.addIssue({ code: 'custom', path: ['referencePrice'], message: 'Bỏ trống giá khi chọn giá liên hệ.' });
      return;
    }
    const raw = v.referencePrice.trim();
    const n = Number(raw);
    if (!raw || !/^\d+$/.test(raw) || !Number.isSafeInteger(n) || n < LIMITS.priceMin || n > LIMITS.priceMax) {
      ctx.addIssue({
        code: 'custom',
        path: ['referencePrice'],
        message: `Nhập giá là số nguyên từ ${LIMITS.priceMin} đến ${LIMITS.priceMax.toLocaleString('vi-VN')} (VND) hoặc chọn giá liên hệ.`,
      });
    }
  });

export type VariantFormValues = z.infer<typeof variantSchema>;