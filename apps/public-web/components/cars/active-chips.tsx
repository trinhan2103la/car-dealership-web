'use client';

import { X } from 'lucide-react';
import { UrlLink } from '@/components/navigation/url-link';
import { carListHref, withChange, type FilterState } from '@/lib/filters-url';
import { formatVnd } from '@/lib/format-price';

interface Chip {
  key: string;
  label: string;
  next: FilterState;
}

/** Mỗi tiêu chí đang bật là một chip; bấm chip là link tới URL đã bỏ tiêu chí đó (về trang 1), đổi URL tại chỗ. */
export function buildChips(state: FilterState, brandNames: Record<string, string>): Chip[] {
  const chips: Chip[] = [];
  if (state.q !== '') chips.push({ key: 'q', label: `“${state.q}”`, next: withChange(state, { q: '' }) });
  for (const v of state.brand)
    chips.push({ key: `brand-${v}`, label: brandNames[v] ?? v, next: withChange(state, { brand: state.brand.filter((x) => x !== v) }) });
  for (const v of state.bodyType)
    chips.push({ key: `body-${v}`, label: v, next: withChange(state, { bodyType: state.bodyType.filter((x) => x !== v) }) });
  for (const v of state.fuel)
    chips.push({ key: `fuel-${v}`, label: v, next: withChange(state, { fuel: state.fuel.filter((x) => x !== v) }) });
  for (const v of state.transmission)
    chips.push({ key: `gear-${v}`, label: v, next: withChange(state, { transmission: state.transmission.filter((x) => x !== v) }) });
  for (const v of state.seats)
    chips.push({ key: `seats-${v}`, label: `${v} chỗ`, next: withChange(state, { seats: state.seats.filter((x) => x !== v) }) });
  if (state.priceMin !== undefined)
    chips.push({ key: 'min', label: `Từ ${formatVnd(state.priceMin)}`, next: withChange(state, { priceMin: undefined }) });
  if (state.priceMax !== undefined)
    chips.push({ key: 'max', label: `Đến ${formatVnd(state.priceMax)}`, next: withChange(state, { priceMax: undefined }) });
  return chips;
}

export function ActiveChips({ state, brandNames }: { state: FilterState; brandNames: Record<string, string> }) {
  const chips = buildChips(state, brandNames);
  if (chips.length === 0) {
    return null;
  }
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Bộ lọc đang áp dụng">
      {chips.map((chip) => (
        <li key={chip.key}>
          <UrlLink mode="replace"
            href={carListHref(chip.next)}
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-secondary px-3 text-sm text-secondary-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {chip.label}
            <X aria-hidden="true" className="size-3.5" />
            <span className="sr-only">Bỏ lọc {chip.label}</span>
          </UrlLink>
        </li>
      ))}
      <li>
        <UrlLink mode="replace" href="/xe" className="inline-flex min-h-8 items-center rounded-sm px-2 text-sm font-medium text-primary hover:underline">
          Xóa tất cả
        </UrlLink>
      </li>
    </ul>
  );
}