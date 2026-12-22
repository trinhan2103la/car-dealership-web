import { Input } from '@car-dealership/ui/components/input';
import { Label } from '@car-dealership/ui/components/label';
import { useEffect, useState } from 'react';
import { NativeSelect } from '@/components/ui/native-select';
import type { FilterDef, TableAction, TableState } from './tableState';

/** Thanh bộ lọc: select, hai biên ngày (Asia/Ho_Chi_Minh), checkbox. Các bộ lọc kết hợp AND ở server. */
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
              <NativeSelect
                id={id}
                value={state.filters[f.key] ?? ''}
                onChange={(e) => dispatch({ type: 'filter', key: f.key, value: e.target.value || undefined })}
              >
                <option value="">{`Tất cả ${f.label.toLowerCase()}`}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </NativeSelect>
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
          <fieldset key={f.key} className="flex items-end gap-2">
            <legend className="sr-only">{f.label}</legend>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`filter-${from}`}>{f.label} từ</Label>
              <Input
                id={`filter-${from}`}
                type="date"
                value={state.filters[from] ?? ''}
                max={state.filters[to]}
                onChange={(e) => dispatch({ type: 'filter', key: from, value: e.target.value || undefined })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`filter-${to}`}>{f.label} đến</Label>
              <Input
                id={`filter-${to}`}
                type="date"
                value={state.filters[to] ?? ''}
                min={state.filters[from]}
                onChange={(e) => dispatch({ type: 'filter', key: to, value: e.target.value || undefined })}
              />
            </div>
          </fieldset>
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
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={text} maxLength={100} onChange={(e) => setText(e.target.value)} className="w-56" />
    </div>
  );
}
