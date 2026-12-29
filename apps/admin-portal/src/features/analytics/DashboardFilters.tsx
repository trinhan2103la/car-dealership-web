import {
  DateRangePicker,
  type DateRange,
} from '@car-dealership/ui/custom/date-range-picker';
import { SelectMenu } from '@car-dealership/ui/custom/select-menu';
import { dayNumber, presetRange } from './dates';
import type { DashboardFilterState, Granularity } from './types';
import { validateRange } from './validate-range';

const PRESETS = [7, 30, 90] as const;

interface Option {
  value: string;
  label: string;
}

/** Độ chi tiết tự chọn theo độ dài khoảng: tới 92 ngày xem theo ngày, dài hơn xem theo tuần. */
export function autoGranularity(from: string, to: string): Granularity {
  const s = dayNumber(from);
  const e = dayNumber(to);
  return s !== null && e !== null && e - s + 1 > 92 ? 'Week' : 'Day';
}

/** Bộ lọc mặc định: 30 ngày đến hết hôm nay (Req 20.1). */
export function defaultFilters(today: string): DashboardFilterState {
  const r = presetRange(30, today);
  return {
    preset: 30,
    ...r,
    granularity: autoGranularity(r.from, r.to),
    showroomId: '',
    carModelId: '',
  };
}

function presetOf(
  range: DateRange,
  today: string,
): DashboardFilterState['preset'] {
  const hit = PRESETS.find((d) => {
    const r = presetRange(d, today);
    return r.from === range.from && r.to === range.to;
  });
  return hit ?? 'custom';
}

/** Bộ lọc dashboard (Req 20.1, 20.4, 20.13): khoảng sai thì không áp dụng, giữ dữ liệu đang hiện. */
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
  const applyRange = (range: DateRange) =>
    onChange({
      ...value,
      ...range,
      preset: presetOf(range, today),
      granularity: autoGranularity(range.from, range.to),
    });

  return (
    <section
      aria-label="Bộ lọc dashboard"
      className="flex flex-wrap items-center gap-2.5 rounded-xl border bg-card p-3"
    >
      <DateRangePicker
        aria-label="Khoảng thời gian"
        className="w-full sm:w-auto sm:min-w-64"
        value={{ from: value.from, to: value.to }}
        today={today}
        onApply={applyRange}
        validate={(r) => {
          const check = validateRange({ start: r.from, end: r.to, today });
          return check.valid ? null : check.message;
        }}
      />
      <SelectMenu
        aria-label="Showroom"
        className="w-full sm:w-56"
        emptyOption
        placeholder="Tất cả showroom"
        options={showroomOptions}
        value={value.showroomId}
        onValueChange={(showroomId) => onChange({ ...value, showroomId })}
      />
      <SelectMenu
        aria-label="Mẫu xe"
        className="w-full sm:w-56"
        emptyOption
        placeholder="Tất cả mẫu xe"
        options={modelOptions}
        value={value.carModelId}
        onValueChange={(carModelId) => onChange({ ...value, carModelId })}
      />
    </section>
  );
}
