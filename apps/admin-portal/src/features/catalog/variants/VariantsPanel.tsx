import { Button } from '@car-dealership/ui/components/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@car-dealership/ui/components/table';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../StatusBadge';
import type { CarVariant } from '../types';
import { VariantFormDialog } from './VariantFormDialog';

const vnd = new Intl.NumberFormat('vi-VN');
const HEAD =
  'h-10 bg-muted px-3.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground';

export function VariantsPanel({
  carModelId,
  variants,
}: {
  carModelId: string;
  variants: CarVariant[];
}) {
  const [editing, setEditing] = useState<CarVariant | 'new' | null>(null);
  return (
    <section
      aria-labelledby="variants-heading"
      className="overflow-hidden rounded-[14px] border bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-5 pb-3">
        <div>
          <h2 id="variants-heading" className="text-[15px] font-bold">
            Phiên bản
          </h2>
          <p className="text-[12.5px] text-muted-foreground">
            Mỗi phiên bản có giá tham khảo hoặc “giá liên hệ” (chỉ một trong
            hai).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditing('new')}>
          <Plus className="size-4" aria-hidden /> Thêm phiên bản
        </Button>
      </div>
      <div className="min-w-0 overflow-x-auto">
        <Table>
          <caption className="sr-only">Các phiên bản của mẫu xe</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={HEAD}>Phiên bản</TableHead>
              <TableHead className={HEAD}>Key spec</TableHead>
              <TableHead className={HEAD}>Giá tham khảo</TableHead>
              <TableHead className={HEAD}>Trạng thái</TableHead>
              <TableHead className={HEAD}>
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-20 text-center text-muted-foreground"
                >
                  Chưa có phiên bản.
                </TableCell>
              </TableRow>
            ) : (
              variants.map((v) => (
                <TableRow key={v.id} className="hover:bg-slate-50">
                  <TableCell className="px-3.5 py-3 font-semibold">
                    {v.name}
                  </TableCell>
                  <TableCell className="px-3.5 py-3 text-[13px] text-muted-foreground">
                    {[v.bodyType, v.fuel, v.transmission, `${v.seats} chỗ`]
                      .filter(Boolean)
                      .join(' · ')}
                  </TableCell>
                  <TableCell className="px-3.5 py-3 tabular-nums">
                    {v.contactForPrice
                      ? 'Liên hệ'
                      : v.referencePrice == null
                        ? '—'
                        : `${vnd.format(v.referencePrice)} đ`}
                  </TableCell>
                  <TableCell className="px-3.5 py-3">
                    <StatusBadge status={v.status} />
                  </TableCell>
                  <TableCell className="px-3.5 py-3 text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      aria-label={`Sửa ${v.name}`}
                      title="Sửa"
                      onClick={() => setEditing(v)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <VariantFormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        carModelId={carModelId}
        variant={editing && editing !== 'new' ? editing : undefined}
      />
    </section>
  );
}
