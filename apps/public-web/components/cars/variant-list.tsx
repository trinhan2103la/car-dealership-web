import { LeadCta } from '@/components/leads/lead-cta';
import { variantKeySpecs } from '@/lib/car-detail-view';
import { displayPrice } from '@/lib/format-price';
import type { PublicVariant } from '@/lib/public-catalog';

/** Chỉ phiên bản Published (Core đã lọc), mỗi phiên bản kèm Key_Spec và giá tham khảo hoặc "Liên hệ" (Req 3.3, 3.5, 3.6). */
export function VariantList({ variants, car }: { variants: readonly PublicVariant[]; car?: { id: string; name: string } }) {
  if (variants.length === 0) {
    return <p className="text-muted-foreground">Chưa có phiên bản nào được công bố.</p>;
  }
  return (
    <ul className="grid gap-3">
      {variants.map((v) => {
        const contact = v.contactForPrice || v.referencePrice === undefined;
        return (
          <li key={v.id} className="grid items-center gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[1fr_auto_auto] sm:gap-6">
            <div>
              <h3 className="font-semibold">{v.name}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{variantKeySpecs(v).map((s) => s.value).join(' · ')}</p>
            </div>
            <div className="sm:text-right">
              <p className={`text-lg font-bold tabular-nums ${contact ? 'text-primary' : ''}`}>{displayPrice(v)}</p>
              <p className="text-xs text-muted-foreground">{contact ? 'Giá liên hệ' : 'Giá tham khảo'}</p>
            </div>
            <LeadCta label="Nhận báo giá" kind="consultation" car={car} variant="outline" size="sm" />
          </li>
        );
      })}
    </ul>
  );
}