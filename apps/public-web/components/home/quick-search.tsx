import { Search } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import type { PublicBrand } from '@/lib/public-catalog';

/** Mốc giá (VND) cho hai ô "Giá từ" / "Giá đến". Khớp tham số `min` / `max` của trang `/xe`. */
const PRICE_STEPS = [
  { value: '300000000', label: '300 triệu' },
  { value: '600000000', label: '600 triệu' },
  { value: '1000000000', label: '1 tỷ' },
  { value: '2000000000', label: '2 tỷ' },
  { value: '3000000000', label: '3 tỷ' },
] as const;

const select =
  'h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

/**
 * Tìm nhanh: form GET sang `/xe?brand=&min=&max=`. Không cần JavaScript, trạng thái lọc nằm trên URL (Req 2).
 * Chưa có thương hiệu (BFF cold start) thì ẩn ô thương hiệu, người dùng vẫn lọc được theo giá.
 */
export function QuickSearch({ brands }: { brands: readonly PublicBrand[] }) {
  return (
    <form
      action="/xe"
      method="get"
      role="search"
      aria-label="Tìm nhanh xe"
      className="mt-8 grid gap-3 rounded-2xl bg-white p-4 text-foreground shadow-xl sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"
    >
      {brands.length > 0 ? (
        <Field id="qs-brand" label="Thương hiệu">
          <select id="qs-brand" name="brand" className={select} defaultValue="">
            <option value="">Tất cả thương hiệu</option>
            {brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      <Field id="qs-min" label="Giá từ">
        <select id="qs-min" name="min" className={select} defaultValue="">
          <option value="">Không giới hạn</option>
          {PRICE_STEPS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="qs-max" label="Giá đến">
        <select id="qs-max" name="max" className={select} defaultValue="">
          <option value="">Không giới hạn</option>
          {PRICE_STEPS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Button type="submit" size="lg" className="h-11 sm:col-span-2 lg:col-span-1">
        <Search aria-hidden="true" />
        Tìm xe
      </Button>
    </form>
  );
}