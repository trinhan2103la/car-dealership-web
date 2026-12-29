import { Input } from '@car-dealership/ui/components/input';
import { DateRangePicker } from '@car-dealership/ui/custom/date-range-picker';
import { Label } from '@car-dealership/ui/components/label';
import { useEffect, useState } from 'react';
import { SelectMenu } from '@car-dealership/ui/custom/select-menu';
import type { FilterDef, TableAction, TableState } from './tableState';

/** Thanh bộ lọc: select, khoảng ngày, ô tìm, checkbox; các bộ lọc kết hợp AND ở server. */
export function FilterBar({
  filters,
  state,
  dispatch,
}: {
  filters: readonly FilterDef[];
  state: TableState;
  dispatch: (action: TableAction) => void;
}) {
  return (
    <>
      {filters.map((f) => {
        if (f.type === 'select') {
          const id = `filter-${f.key}`;
          return (
            <div key={f.key} className="flex flex-col">
              <Label htmlFor={id} className="sr-only">{f.label}</Label>
              <SelectMenu
                id={id}
                aria-label={f.label}
                className="min-w-44"
                emptyOption
                placeholder={`Tất cả ${f.label.toLowerCase()}`}
                options={f.options}
                value={state.filters[f.key] ?? ''}
                onValueChange={(v) => dispatch({ type: 'filter', key: f.key, value: v || undefined })}
              />

            </div>
          );
        }
        if (f.type === 'text') {
          return <TextFilter key={f.key} id={`filter-${f.key}`} label={f.label} value={state.filters[f.key] ?? ''} onCommit={(v) => dispatch({ type: 'filter', key: f.key, value: v || undefined })} />;
        }
        if (f.type === 'checkbox') {
          const id = `filter-${f.key}`;
          return (
            <div key={f.key} className="flex items-center gap-2 self-center rounded-full border bg-card px-3 py-1.5 text-sm">
              <input
                id={id}
                type="checkbox"
                className="size-4"
                checked={state.filters[f.key] === 'true'}
                onChange={(e) => dispatch({ type: 'filter', key: f.key, value: e.target.checked ? 'true' : undefined })}
              />
              <Label htmlFor={id}>{f.label}</Label>
            </div>
          );
        }
        const from = `${f.key}From`;
        const to = `${f.key}To`;
        return (
          <DateRangePicker
            key={f.key}
            id={`filter-${f.key}`}
            aria-label={f.label}
            placeholder={`${f.label}: dd/mm/yyyy → dd/mm/yyyy`}
            className="w-64"
            value={state.filters[from] ? { from: state.filters[from]!, to: state.filters[to] ?? state.filters[from]! } : null}
            onApply={(r) => dispatch({ type: 'filters', values: { [from]: r.from, [to]: r.to } })}
            onClear={() => dispatch({ type: 'filters', values: { [from]: undefined, [to]: undefined } })}
          />
        );
      })}
    </>
  );
}
/** Ô nhập văn bản: gửi lên URL sau 300 ms ngừng gõ (hoặc Enter), không gọi API ở mỗi phím. */
function TextFilter({ id, label, value, onCommit }: { id: string; label: string; value: string; onCommit: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text.trim() === value) return;
    const t = setTimeout(() => onCommit(text.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, value]);
  return (
    <div className="flex flex-col">
      <Label htmlFor={id} className="sr-only">{label}</Label>
      <Input id={id} value={text} placeholder={label} maxLength={100} onChange={(e) => setText(e.target.value)} className="h-[38px] w-56 rounded-lg bg-card" />
    </div>
  );
}
