import { Button } from '@car-dealership/ui/components/button';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@car-dealership/ui/components/table';
import { useState } from 'react';
import { StatusBadge } from '../StatusBadge';
import type { CarVariant } from '../types';
import { VariantFormDialog } from './VariantFormDialog';

const vnd = new Intl.NumberFormat('vi-VN');

export function VariantsPanel({ carModelId, variants }: { carModelId: string; variants: CarVariant[] }) {
  const [editing, setEditing] = useState<CarVariant | 'new' | null>(null);
  return (
    <section aria-labelledby="variants-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="variants-heading" className="text-lg font-semibold">Phiên bản</h2>
        <Button onClick={() => setEditing('new')}>Thêm phiên bản</Button>
      </div>
      <div className="min-w-0 overflow-x-auto rounded-md border">
        <Table>
          <caption className="sr-only">Các phiên bản của mẫu xe</caption>
          <TableHeader>
            <TableRow>
              <TableHead>Tên</TableHead>
              <TableHead>Giá</TableHead>
              <TableHead>Thông số chính</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead><span className="sr-only">Thao tác</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="h-20 text-center text-muted-foreground">Chưa có phiên bản.</TableCell></TableRow>
            ) : (
              variants.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="font-medium">{v.name}</TableCell>
                  <TableCell>{v.contactForPrice ? 'Liên hệ' : v.referencePrice == null ? '—' : `${vnd.format(v.referencePrice)} đ`}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {[v.bodyType, v.fuel, v.transmission, `${v.seats} chỗ`, v.engine, v.power].filter(Boolean).join(' · ')}
                  </TableCell>
                  <TableCell><StatusBadge status={v.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setEditing(v)}>Sửa</Button>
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