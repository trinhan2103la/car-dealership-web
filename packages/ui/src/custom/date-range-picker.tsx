'use client';

import * as React from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  XIcon,
} from 'lucide-react';
import { cn } from '../lib/utils';

/** Khoảng ngày dạng `YYYY-MM-DD` (gồm hai biên). */
export interface DateRange {
  from: string;
  to: string;
}

export interface DateRangePreset {
  label: string;
  range: (today: string) => DateRange;
}

const DAY_MS = 86_400_000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function toNum(iso: string): number | null {
  const m = ISO.exec(iso);
  if (!m) return null;
  const ms = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!);
  const d = new Date(ms);
  return d.getUTCDate() === +m[3]! && d.getUTCMonth() === +m[2]! - 1
    ? ms / DAY_MS
    : null;
}
const fromNum = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const shift = (iso: string, days: number) => fromNum((toNum(iso) ?? 0) + days);
const monthStart = (iso: string) => iso.slice(0, 8) + '01';
function addMonths(iso: string, n: number): string {
  const d = new Date(`${monthStart(iso)}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
const lastOfMonth = (iso: string) => shift(addMonths(iso, 1), -1);

/** `YYYY-MM-DD` → `dd/MM/yyyy`. */
export function formatDmy(iso: string): string {
  const m = ISO.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}
/** `d/M/yyyy` hoặc `dd/MM/yyyy` → `YYYY-MM-DD`; sai thì `null`. */
function parseDmy(text: string): string | null {
  const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(text);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`;
  return toNum(iso) === null ? null : iso;
}

export const DEFAULT_DATE_PRESETS: readonly DateRangePreset[] = [
  { label: 'Hôm nay', range: (t) => ({ from: t, to: t }) },
  {
    label: 'Hôm qua',
    range: (t) => ({ from: shift(t, -1), to: shift(t, -1) }),
  },
  { label: '7 ngày qua', range: (t) => ({ from: shift(t, -6), to: t }) },
  { label: '30 ngày qua', range: (t) => ({ from: shift(t, -29), to: t }) },
  { label: '90 ngày qua', range: (t) => ({ from: shift(t, -89), to: t }) },
  { label: 'Tháng này', range: (t) => ({ from: monthStart(t), to: t }) },
  {
    label: 'Tháng trước',
    range: (t) => {
      const start = addMonths(t, -1);
      return { from: start, to: lastOfMonth(start) };
    },
  },
];

/** Nhãn ngắn của khoảng: một ngày thì chỉ hiện ngày đó. */
export function formatRange(r: DateRange): string {
  return r.from === r.to
    ? formatDmy(r.from)
    : `${formatDmy(r.from)} → ${formatDmy(r.to)}`;
}

const VN_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export interface DateRangePickerProps {
  /** `null` là chưa chọn (bộ lọc không áp dụng). */
  value: DateRange | null;
  onApply: (range: DateRange) => void;
  /** Có thì hiện nút xóa trong ô khi đã chọn. */
  onClear?: () => void;
  /** Hôm nay (`YYYY-MM-DD`); mặc định theo giờ Việt Nam. */
  today?: string;
  /** Ngày sau `max` bị khóa; mặc định không giới hạn. */
  max?: string;
  placeholder?: string;
  presets?: readonly DateRangePreset[];
  /** Trả thông báo lỗi khi khoảng không hợp lệ; `null` là hợp lệ. */
  validate?: (range: DateRange) => string | null;
  id?: string;
  className?: string;
  'aria-label'?: string;
}

/** Chọn khoảng ngày trong một ô: lịch tháng, ô Từ/Đến, chọn nhanh, nút Áp dụng. Bấm cùng một ngày hai lần để lọc riêng ngày đó. */
export function DateRangePicker({
  value,
  onApply,
  onClear,
  today = VN_DATE.format(new Date()),
  max,
  placeholder = 'dd/mm/yyyy → dd/mm/yyyy',
  presets = DEFAULT_DATE_PRESETS,
  validate,
  id,
  className,
  'aria-label': ariaLabel = 'Khoảng thời gian',
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [from, setFrom] = React.useState(value?.from ?? today);
  const [to, setTo] = React.useState<string | null>(value?.to ?? null);
  const [field, setField] = React.useState<'from' | 'to'>('from');
  const [month, setMonth] = React.useState(monthStart(value?.to ?? today));
  const [error, setError] = React.useState<string | null>(null);
  const vFrom = value?.from;
  const vTo = value?.to;

  React.useEffect(() => {
    if (!open) return;
    setFrom(vFrom ?? today);
    setTo(vTo ?? null);
    setField('from');
    setMonth(monthStart(vTo ?? today));
    setError(null);
  }, [open, vFrom, vTo, today]);

  const pick = (day: string) => {
    setError(null);
    if (field === 'from') {
      setFrom(day);
      if (to && to < day) setTo(null);
      setField('to');
    } else if (day < from) {
      setFrom(day);
    } else {
      setTo(day);
      setField('from');
    }
  };

  const applyPreset = (p: DateRangePreset) => {
    const r = p.range(today);
    setFrom(r.from);
    setTo(r.to);
    setMonth(monthStart(r.to));
    setField('from');
    setError(null);
  };

  const apply = () => {
    const range = { from, to: to ?? from };
    const msg = validate?.(range) ?? null;
    if (msg) {
      setError(msg);
      return;
    }
    onApply(range);
    setOpen(false);
  };

  const grid = React.useMemo(() => {
    const first = toNum(month)!;
    const offset = (new Date(first * DAY_MS).getUTCDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, i) => fromNum(first - offset + i));
  }, [month]);
  const end = to ?? from;
  const single = from === end;
  const selectedPreset = presets.find((p) => {
    const r = p.range(today);
    return r.from === from && r.to === end;
  });

  const clearable = !!value && !!onClear;
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <span className={cn('relative inline-flex min-w-0', className)}>
        <PopoverPrimitive.Trigger asChild>
          <button
            type="button"
            id={id}
            aria-label={`${ariaLabel}: ${value ? formatRange(value) : 'chưa chọn'}`}
            aria-haspopup="dialog"
            className={cn(
              'inline-flex h-[38px] w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs outline-none transition-[color,box-shadow,border-color] tabular-nums',
              'hover:border-slate-300 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/35',
              'aria-expanded:border-ring aria-expanded:ring-[3px] aria-expanded:ring-ring/20',
              clearable && 'pr-8',
            )}
          >
            <CalendarDaysIcon
              aria-hidden
              className="size-4 shrink-0 text-slate-500"
            />
            <span className={cn('truncate', !value && 'text-muted-foreground')}>
              {value ? formatRange(value) : placeholder}
            </span>
          </button>
        </PopoverPrimitive.Trigger>
        {clearable ? (
          <button
            type="button"
            aria-label={`Xóa ${ariaLabel.toLowerCase()}`}
            onClick={onClear}
            className="absolute right-2 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-foreground"
          >
            <XIcon aria-hidden className="size-3.5" />
          </button>
        ) : null}
      </span>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          role="dialog"
          aria-label={ariaLabel}
          className={cn(
            'z-50 w-[580px] max-w-[calc(100vw-24px)] rounded-xl border border-slate-200 bg-popover text-popover-foreground shadow-lg shadow-slate-900/10',
            'animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
          )}
        >
          <div className="flex flex-col gap-4 p-4 sm:flex-row">
            <div className="w-full shrink-0 sm:w-[264px]">
              <div className="mb-2 flex items-center justify-between text-slate-500">
                <div className="flex">
                  <NavButton
                    label="Năm trước"
                    onClick={() => setMonth((m) => addMonths(m, -12))}
                  >
                    <ChevronsLeftIcon className="size-4" />
                  </NavButton>
                  <NavButton
                    label="Tháng trước"
                    onClick={() => setMonth((m) => addMonths(m, -1))}
                  >
                    <ChevronLeftIcon className="size-4" />
                  </NavButton>
                </div>
                <span
                  className="text-sm font-semibold text-foreground"
                  aria-live="polite"
                >
                  Tháng {+month.slice(5, 7)} - {month.slice(0, 4)}
                </span>
                <div className="flex">
                  <NavButton
                    label="Tháng sau"
                    onClick={() => setMonth((m) => addMonths(m, 1))}
                  >
                    <ChevronRightIcon className="size-4" />
                  </NavButton>
                  <NavButton
                    label="Năm sau"
                    onClick={() => setMonth((m) => addMonths(m, 12))}
                  >
                    <ChevronsRightIcon className="size-4" />
                  </NavButton>
                </div>
              </div>
              <div className="grid grid-cols-7 text-center" role="grid">
                {WEEKDAYS.map((d) => (
                  <span
                    key={d}
                    className="py-1.5 text-xs font-semibold text-slate-500"
                  >
                    {d}
                  </span>
                ))}
                {grid.map((day) => {
                  const inMonth = day.slice(0, 7) === month.slice(0, 7);
                  const isEdge = day === from || day === end;
                  const inRange = day > from && day < end;
                  const disabled = !!max && day > max;
                  return (
                    <div
                      key={day}
                      className={cn(
                        'flex h-9 items-center justify-center',
                        !single && (inRange || isEdge) && 'bg-blue-50',
                        !single && day === from && 'rounded-l-lg',
                        !single && day === end && 'rounded-r-lg',
                      )}
                    >
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={formatDmy(day)}
                        aria-pressed={isEdge}
                        onClick={() => pick(day)}
                        className={cn(
                          'size-8 rounded-lg text-sm tabular-nums transition-colors duration-150',
                          isEdge
                            ? 'bg-primary font-semibold text-primary-foreground'
                            : disabled
                              ? 'cursor-not-allowed text-slate-300'
                              : cn(
                                  'hover:bg-blue-100',
                                  inMonth
                                    ? 'text-foreground'
                                    : 'text-slate-400',
                                  day === today && 'ring-1 ring-primary/50',
                                ),
                        )}
                      >
                        {+day.slice(8)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <DateField
                label="Từ ngày"
                value={from}
                active={field === 'from'}
                onFocus={() => setField('from')}
                onCommit={(iso) => {
                  setFrom(iso);
                  if (to && iso > to) setTo(iso);
                  setMonth(monthStart(iso));
                  setError(null);
                }}
              />
              <DateField
                label="Đến ngày"
                value={to ?? ''}
                active={field === 'to'}
                onFocus={() => setField('to')}
                onCommit={(iso) => {
                  setTo(iso);
                  setMonth(monthStart(iso));
                  setError(null);
                }}
              />
              <div>
                <div className="mb-1.5 text-xs font-medium text-slate-600">
                  Chọn nhanh
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      aria-pressed={selectedPreset === p}
                      onClick={() => applyPreset(p)}
                      className={cn(
                        'h-8 rounded-full border text-[13px] transition-colors duration-150',
                        selectedPreset === p
                          ? 'border-primary bg-primary/5 font-semibold text-primary'
                          : 'border-transparent bg-slate-100 text-slate-700 hover:bg-slate-200',
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 border-t px-4 py-2.5">
            <span
              className={cn(
                'mr-auto text-[13px]',
                error
                  ? 'font-medium text-destructive'
                  : 'text-muted-foreground',
              )}
              role={error ? 'alert' : undefined}
            >
              {error ??
                (single
                  ? `Một ngày: ${formatDmy(from)}`
                  : `${(toNum(end)! - toNum(from)! + 1).toLocaleString('vi-VN')} ngày`)}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-8 rounded-lg px-3 text-sm text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={apply}
              className="h-8 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Áp dụng
            </button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

function DateField({
  label,
  value,
  active,
  onFocus,
  onCommit,
}: {
  label: string;
  value: string;
  active: boolean;
  onFocus: () => void;
  onCommit: (iso: string) => void;
}) {
  const [text, setText] = React.useState(value ? formatDmy(value) : '');
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => {
    setText(value ? formatDmy(value) : '');
    setBad(false);
  }, [value]);
  const commit = () => {
    const iso = parseDmy(text);
    if (iso) onCommit(iso);
    else setBad(text.trim() !== '');
  };
  return (
    <label
      className={cn(
        'block rounded-lg border px-3 py-2 transition-colors duration-150',
        active ? 'border-blue-300 bg-blue-50/60' : 'border-slate-200',
      )}
    >
      <span className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </span>
      <input
        type="text"
        inputMode="numeric"
        placeholder="dd/mm/yyyy"
        value={text}
        aria-invalid={bad || undefined}
        onFocus={onFocus}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          }
        }}
        className="h-7 w-full bg-transparent text-sm tabular-nums outline-none aria-invalid:text-destructive"
      />
    </label>
  );
}

function NavButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-foreground"
    >
      {children}
    </button>
  );
}
