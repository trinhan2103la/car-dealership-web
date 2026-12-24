'use client';
import { useEffect, useState } from 'react';
import { Button } from '@car-dealership/ui/components/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@car-dealership/ui/components/dialog';
import { LEAD_KIND_LABELS, type LeadKind } from '@/lib/leads/lead-schema';
import { parsePublicCarList } from '@/lib/public-catalog';
import { parsePublicShowrooms } from '@/lib/public-showrooms';
import { LeadForm, type LeadCarOption, type LeadShowroomOption } from './lead-form';
interface Options {
  cars: LeadCarOption[];
  showrooms: LeadShowroomOption[];
}
let optionsPromise: Promise<Options> | null = null;
/** Mẫu xe Published và Showroom Active cho ô chọn (gọi một lần mỗi trang, qua rewrite `/api/*`). Lỗi → danh sách rỗng. */
function loadOptions(): Promise<Options> {
  const get = (path: string) =>
    fetch(path, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15_000) })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  optionsPromise ??= Promise.all([
    get('/api/public/cars?page=1&pageSize=48&sort=name_asc'),
    get('/api/public/showrooms'),
  ]).then(([cars, showrooms]) => {
    if (cars === null || showrooms === null) optionsPromise = null;
    return {
      cars: (parsePublicCarList(cars)?.items ?? []).map((c) => ({ id: c.id, name: `${c.brandName} ${c.name}` })),
      showrooms: parsePublicShowrooms(showrooms).map((s) => ({ id: s.id, name: s.name, openingHours: s.openingHours })),
    };
  });
  return optionsPromise;
}
export interface LeadDialogButtonProps {
  label: string;
  kind: LeadKind;
  car?: LeadCarOption;
  showroomId?: string;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}
/**
 * Nút mở hộp thoại Lead (thiết kế `public.js`: một hộp thoại, chọn 1 trong 3 loại). Mỗi lần mở là một form mới; trong lúc mở,
 * đổi loại vẫn giữ dữ liệu đã nhập của loại đó.
 */
export function LeadDialogButton({ label, kind, car, showroomId, variant = 'default', size = 'default', className }: LeadDialogButtonProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<LeadKind>(kind);
  const [session, setSession] = useState(0);
  const [options, setOptions] = useState<Options>({ cars: car ? [car] : [], showrooms: [] });
  useEffect(() => {
    if (!open) return;
    let live = true;
    void loadOptions().then((o) => {
      if (!live) return;
      setOptions({ showrooms: o.showrooms, cars: car && !o.cars.some((c) => c.id === car.id) ? [car, ...o.cars] : o.cars });
    });
    return () => {
      live = false;
    };
  }, [open, car]);
  const onOpenChange = (next: boolean) => {
    if (next) {
      setActive(kind);
      setSession((s) => s + 1);
    }
    setOpen(next);
  };
  return (
    <>
      <Button type="button" variant={variant} size={size} className={className} onClick={() => onOpenChange(true)}>
        {label}
      </Button>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{LEAD_KIND_LABELS[active]}</DialogTitle>
            <DialogDescription>Nhân viên sẽ liên hệ lại trong giờ làm việc.</DialogDescription>
          </DialogHeader>
          <div role="group" aria-label="Loại yêu cầu" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1 text-sm">
            {(Object.keys(LEAD_KIND_LABELS) as LeadKind[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={active === k}
                onClick={() => setActive(k)}
                className="rounded-md px-2 py-1.5 font-medium aria-pressed:bg-background aria-pressed:shadow-sm"
              >
                {LEAD_KIND_LABELS[k]}
              </button>
            ))}
          </div>
          {(Object.keys(LEAD_KIND_LABELS) as LeadKind[]).map((k) => (
            <div key={`${session}-${k}`} hidden={active !== k}>
              <LeadForm
                kind={k}
                cars={options.cars}
                showrooms={options.showrooms}
                initial={{ carModelId: car?.id ?? '', showroomId: showroomId ?? '' }}
                onCancel={() => setOpen(false)}
              />
            </div>
          ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
