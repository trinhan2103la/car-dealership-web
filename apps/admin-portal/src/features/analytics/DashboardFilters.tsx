import { Button } from '@car-dealership/ui/components/button';
import { Input } from '@car-dealership/ui/components/input';
import { useState } from 'react';
import { NativeSelect } from '@/components/ui/native-select';
import { presetRange } from './dates';
import {
  GRANULARITY_LABEL,
  type DashboardFilterState,
  type Granularity,
} from './types';
import { fetchIfValid } from './validate-range';

const PRESETS = [7, 30, 90] as const;

interface Option {
  value: string;
  label: string;
}

/** Bo loc mac dinh: 30 ngay den het hom nay, theo ngay (Req 20.1). */
export function defaultFilters(today: string): DashboardFilterState {
  return {
    preset: 30,
    ...presetRange(30, today),
    granularity: 'Day',
    showroomId: '',
    carModelId: '',
  };
}

/**
 * Bo loc dashboard (Req 20.1, 20.4, 20.13). Khoang tuy chon sai (start > end, > 366 ngay, end > hom nay) thi KHONG goi
 * `onChange`: bo loc dang ap dung va du lieu dang hien giu nguyen, chi hien quy tac bi vi pham.
 */
export function DashboardFilters({
  value,
  today,
  showroomOptions,
  modelOptions,
  onChange,
}: {
  value: DashboardFilterState;
  today: string;
  showroomOptions: readonly Option[];
  modelOptions: readonly Option[];
  onChange: (next: DashboardFilterState) => void;
}) {
  const [draft, setDraft] = useState({ from: value.from, to: value.to });
  const [error, setError] = useState<string | null>(null);
  const [showCustom, setShowCustom] = useState(value.preset === 'custom');
  const customOpen = showCustom || value.preset === 'custom';

  const applyPreset = (days: (typeof PRESETS)[number]) => {
    const r = presetRange(days, today);
    setDraft(r);
    setError(null);
    setShowCustom(false);
    onChange({ ...value, preset: days, ...r });
  };
  const editRange = (next: { from: string; to: string }) => {
    setDraft(next);
    const check = fetchIfValid(
      { start: next.from, end: next.to, today },
      (range) => onChange({ ...value, preset: 'custom', ...range }),
    );
    setError(check.valid ? null : check.message);
  };

  return (
    <section
      aria-label="Bộ lọc dashboard"
      className="flex flex-wrap items-center gap-x-2.5 gap-y-2 rounded-xl border bg-card p-3"
    >
      <div role="group" aria-label="Khoảng nhanh" className="flex gap-1.5">
        {PRESETS.map((d) => (
          <Button
            key={d}
            type="button"
            size="sm"
            variant={value.preset === d ? 'default' : 'outline'}
            aria-pressed={value.preset === d}
            onClick={() => applyPreset(d)}
          >
            {d} ngày
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={customOpen ? 'default' : 'outline'}
          aria-pressed={customOpen}
          onClick={() => setShowCustom((v) => !v)}
        >
          Tùy chọn
        </Button>
      </div>
      <NativeSelect
        aria-label="Độ chi tiết"
        className="w-auto"
        value={value.granularity}
        onChange={(e) => onChange({ ...value, granularity: e.target.value as Granularity })}
      >
        {(Object.keys(GRANULARITY_LABEL) as Granularity[]).map((g) => (
          <option key={g} value={g}>
            Theo {GRANULARITY_LABEL[g].toLowerCase()}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label="Showroom"
        className="w-auto"
        value={value.showroomId}
        onChange={(e) => onChange({ ...value, showroomId: e.target.value })}
      >
        <option value="">Tất cả showroom</option>
        {showroomOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label="Mẫu xe"
        className="w-auto"
        value={value.carModelId}
        onChange={(e) => onChange({ ...value, carModelId: e.target.value })}
      >
        <option value="">Tất cả mẫu xe</option>
        {modelOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
      {customOpen && (
        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label="Từ ngày"
            className="w-auto"
            max={today}
            value={draft.from}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'an-range-error' : undefined}
            onChange={(e) => editRange({ ...draft, from: e.target.value })}
          />
          <span aria-hidden className="text-muted-foreground">–</span>
          <Input
            type="date"
            aria-label="Đến ngày"
            className="w-auto"
            max={today}
            value={draft.to}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'an-range-error' : undefined}
            onChange={(e) => editRange({ ...draft, to: e.target.value })}
          />
        </div>
      )}
      <span className="ml-auto text-[13px] tabular-nums text-muted-foreground" data-testid="applied-range">
        {formatRangeText(value.from)} - {formatRangeText(value.to)}
      </span>
      {error && (
        <p
          id="an-range-error"
          role="alert"
          className="basis-full text-sm font-medium text-destructive"
        >
          {error} Dữ liệu đang hiển thị vẫn theo khoảng trước đó.
        </p>
      )}
    </section>
  );
}

/** YYYY-MM-DD -> dd/MM/yyyy. */
function formatRangeText(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? d + '/' + m + '/' + y : iso;
}