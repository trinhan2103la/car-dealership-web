'use client';

import { useRef, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@car-dealership/ui/components/sheet';
import { UrlLink, navigateUrl } from '@/components/navigation/url-link';
import {
  SORT_KEYS,
  SORT_LABELS,
  activeFilterCount,
  carListHref,
  withChange,
  type FilterState,
  type SortKey,
} from '@/lib/filters-url';
import { formatVnd, parseVnd } from '@/lib/format-price';

/** Giá trị lọc khớp dữ liệu Core (xem seed demo). Core không có endpoint liệt kê nên khai báo tĩnh ở đây. */
const BODY_TYPES = ['Sedan', 'SUV', 'MPV', 'Hatchback', 'Bán tải'];
const FUELS = ['Xăng', 'Dầu', 'Hybrid', 'Điện'];
const TRANSMISSIONS = ['Số sàn', 'Số tự động', 'Số tự động vô cấp', 'Ly hợp kép'];
const SEATS = [2, 4, 5, 7, 8, 9];

export interface BrandOption {
  slug: string;
  name: string;
}

/**
 * Mọi thay đổi bộ lọc đi qua đây: tính URL mới bằng `withChange` (về trang 1) rồi `history.replaceState`. Next đồng bộ
 * `useSearchParams` mà không render lại trang ở server; danh sách tự lấy lại ở client (TanStack Query). Không giữ state riêng.
 */
function useApply(state: FilterState) {
  const apply = (patch: Partial<FilterState>) => navigateUrl(carListHref(withChange(state, patch)), 'replace');
  return { apply };
}

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

const checkbox = 'size-4 rounded border-input accent-[var(--primary)]';
const input =
  'h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function CheckGroup({
  legend,
  name,
  options,
  selected,
  onToggle,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  selected: readonly string[];
  onToggle: (value: string) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="grid gap-1">
        {options.map((o) => (
          <label key={o.value} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={name}
              value={o.value}
              checked={selected.includes(o.value)}
              onChange={() => onToggle(o.value)}
              className={checkbox}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Bảng bộ lọc: dùng ở cột trái (desktop) và trong Sheet (mobile). */
export function FilterPanel({ brands, state, idPrefix }: { brands: readonly BrandOption[]; state: FilterState; idPrefix: string }) {
  const { apply } = useApply(state);
  const commitPrice = (key: 'priceMin' | 'priceMax', raw: string) => {
    const value = parseVnd(raw);
    if (value !== state[key]) {
      apply({ [key]: value });
    }
  };
  const priceField = (key: 'priceMin' | 'priceMax', label: string, placeholder: string) => (
    <input
      // `key` buộc ô nhập dựng lại khi URL đổi (ví dụ bấm "Xóa tất cả"), nên không cần state riêng.
      key={`${key}-${state[key] ?? ''}`}
      id={`${idPrefix}-${key}`}
      defaultValue={state[key] === undefined ? '' : formatVnd(state[key]).replace(' ₫', '')}
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      placeholder={placeholder}
      onBlur={(e) => commitPrice(key, e.currentTarget.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitPrice(key, e.currentTarget.value);
        }
      }}
      className={`${input} tabular-nums`}
    />
  );

  return (
    <div className="grid gap-5">
      {brands.length > 0 ? (
        <CheckGroup
          legend="Thương hiệu"
          name="brand"
          options={brands.map((b) => ({ value: b.slug, label: b.name }))}
          selected={state.brand}
          onToggle={(v) => apply({ brand: toggle(state.brand, v) })}
        />
      ) : null}
      <CheckGroup
        legend="Kiểu thân xe"
        name="body"
        options={BODY_TYPES.map((v) => ({ value: v, label: v }))}
        selected={state.bodyType}
        onToggle={(v) => apply({ bodyType: toggle(state.bodyType, v) })}
      />
      <CheckGroup
        legend="Nhiên liệu"
        name="fuel"
        options={FUELS.map((v) => ({ value: v, label: v }))}
        selected={state.fuel}
        onToggle={(v) => apply({ fuel: toggle(state.fuel, v) })}
      />
      <CheckGroup
        legend="Hộp số"
        name="gear"
        options={TRANSMISSIONS.map((v) => ({ value: v, label: v }))}
        selected={state.transmission}
        onToggle={(v) => apply({ transmission: toggle(state.transmission, v) })}
      />
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Số chỗ ngồi</legend>
        <div className="flex flex-wrap gap-2">
          {SEATS.map((n) => {
            const on = state.seats.includes(n);
            return (
              <button
                key={n}
                type="button"
                aria-pressed={on}
                onClick={() => apply({ seats: toggle(state.seats, n) })}
                className={`min-h-10 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                  on ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-accent'
                }`}
              >
                {n} chỗ
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Giá tham khảo (₫)</legend>
        <div className="flex items-center gap-2">
          {priceField('priceMin', 'Giá từ', 'Từ')}
          <span aria-hidden="true">–</span>
          {priceField('priceMax', 'Giá đến', 'Đến')}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Ví dụ 500.000.000 – 1.000.000.000. Nhấn Enter hoặc chuyển ô để áp dụng.</p>
      </fieldset>
    </div>
  );
}

/**
 * Ô tìm kiếm: gõ xong 300 ms mới cập nhật URL để không gọi BFF theo từng phím (Req 2.8). Ô nhập có state riêng để
 * không bị dựng lại (mất focus) khi chính nó đổi URL; chỉ đồng bộ theo URL khi từ khóa đổi từ nơi khác (bỏ chip, xóa lọc).
 */
export function SearchBox({ state }: { state: FilterState }) {
  const { apply } = useApply(state);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [value, setValue] = useState(state.q);
  const [syncedQ, setSyncedQ] = useState(state.q);
  if (state.q !== syncedQ) {
    setSyncedQ(state.q);
    if (state.q !== value.trim()) {
      setValue(state.q);
    }
  }
  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor="car-q" className="sr-only">
        Tìm theo hãng, mẫu xe, phiên bản
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        id="car-q"
        type="search"
        maxLength={100}
        value={value}
        placeholder="Tìm theo hãng, mẫu xe, phiên bản…"
        onChange={(e) => {
          const next = e.currentTarget.value;
          setValue(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            if (next.trim() !== state.q) apply({ q: next.trim() });
          }, 300);
        }}
        className={`${input} h-11 pl-9`}
      />
    </div>
  );
}

export function SortSelect({ state }: { state: FilterState }) {
  const { apply } = useApply(state);
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="car-sort" className="hidden text-sm whitespace-nowrap text-muted-foreground sm:block">
        Sắp xếp
      </label>
      <select
        id="car-sort"
        value={state.sort}
        onChange={(e) => apply({ sort: e.currentTarget.value as SortKey })}
        className={`${input} h-11 min-w-40`}
      >
        {SORT_KEYS.map((key) => (
          <option key={key} value={key}>
            {SORT_LABELS[key]}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Bộ lọc dạng bottom sheet cho màn hình nhỏ (< lg). */
export function MobileFilters({
  brands,
  state,
  totalItems,
}: {
  brands: readonly BrandOption[];
  state: FilterState;
  totalItems: number | undefined;
}) {
  const count = activeFilterCount(state);
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="h-11 lg:hidden">
          <SlidersHorizontal aria-hidden="true" />
          Bộ lọc
          {count > 0 ? (
            <span className="ml-1 rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">{count}</span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85dvh] gap-0 rounded-t-2xl p-0">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle>Bộ lọc</SheetTitle>
          <SheetDescription className="sr-only">Lọc danh sách mẫu xe</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <FilterPanel brands={brands} state={state} idPrefix="m" />
        </div>
        <SheetFooter className="flex-row gap-2 border-t px-4 py-3">
          <Button asChild variant="outline" className="flex-1">
            <UrlLink href="/xe" mode="replace">
              Xóa bộ lọc
            </UrlLink>
          </Button>
          <SheetClose asChild>
            <Button className="flex-1">{totalItems === undefined ? 'Xem kết quả' : `Xem ${totalItems} kết quả`}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}