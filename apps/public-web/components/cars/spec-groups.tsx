'use client';

import { useState } from 'react';
import { variantKeySpecs } from '@/lib/car-detail-view';
import type { PublicVariant } from '@/lib/public-catalog';

function SpecTable({ caption, rows }: { caption: string; rows: { name: string; value: string }[] }) {
  return (
    <table className="w-full text-sm">
      <caption className="bg-muted px-4 py-2 text-left font-semibold">{caption}</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name} className="border-t">
            <th scope="row" className="w-2/5 px-4 py-2.5 text-left font-normal text-muted-foreground">
              {r.name}
            </th>
            <td className="px-4 py-2.5">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Thông số kỹ thuật theo phiên bản (chọn bằng ô chọn có nhãn). Nhóm Extra_Spec không có mục nào thì không render (Req 3.4):
 * parse đã loại, ở đây kiểm lại để component an toàn khi dùng riêng.
 */
export function SpecGroups({ variants }: { variants: readonly PublicVariant[] }) {
  const [selected, setSelected] = useState(variants[0]?.id);
  const variant = variants.find((v) => v.id === selected) ?? variants[0];
  if (!variant) {
    return <p className="text-muted-foreground">Chưa có thông số.</p>;
  }
  const key = variantKeySpecs(variant).map((s) => ({ name: s.label, value: s.value }));
  const groups = variant.extraSpecGroups.filter((g) => g.items.length > 0);

  return (
    <div>
      {variants.length > 1 ? (
        <div className="mb-4 max-w-xs">
          <label htmlFor="spec-variant" className="mb-1 block text-sm font-medium">
            Phiên bản
          </label>
          <select
            id="spec-variant"
            value={variant.id}
            onChange={(e) => setSelected(e.currentTarget.value)}
            className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <div className="grid gap-4">
        {key.length > 0 ? (
          <div className="overflow-hidden rounded-xl border">
            <SpecTable caption="Thông số chính" rows={key} />
          </div>
        ) : null}
        {groups.map((g) => (
          <div key={g.group} className="overflow-hidden rounded-xl border">
            <SpecTable caption={g.group} rows={g.items.map((i) => ({ name: i.name, value: i.unit ? `${i.value} ${i.unit}` : i.value }))} />
          </div>
        ))}
      </div>
    </div>
  );
}