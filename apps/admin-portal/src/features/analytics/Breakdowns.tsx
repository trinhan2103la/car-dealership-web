import { Card } from '@car-dealership/ui/components/card';
import { DemoBadge } from './MetricCard';
import { formatCount } from './metrics';
import type { LeadCounts, TestDriveCounts, TopCarModel, UnsupportedMetric } from './types';

const MVP_LABEL = 'Không hỗ trợ trong MVP';

function Rows({ rows }: { rows: readonly (readonly [string, number | undefined])[] }) {
  return (
    <dl className="grid gap-1.5">
      {rows.map(([label, n]) => (
        <div key={label} className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-semibold tabular-nums">{formatCount(n)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Lead theo 3 loai (Req 20.1). */
export function LeadBreakdown({ leads, demo }: { leads?: LeadCounts; demo?: boolean }) {
  return (
    <Card className="gap-3 p-4" aria-labelledby="an-leads-title" role="region">
      <div className="flex items-center gap-2">
        <h2 id="an-leads-title" className="text-base font-bold">Lead theo loại</h2>
        {demo && <DemoBadge />}
      </div>
      <Rows
        rows={[
          ['Yêu cầu tư vấn', leads?.consultation],
          ['Đăng ký lái thử', leads?.testDrive],
          ['Liên hệ showroom', leads?.showroomContact],
        ]}
      />
    </Card>
  );
}

/** Test_Drive theo 4 trang thai (Req 20.1). */
export function TestDriveBreakdown({ testDrives, demo }: { testDrives?: TestDriveCounts; demo?: boolean }) {
  return (
    <Card className="gap-3 p-4" aria-labelledby="an-td-title" role="region">
      <div className="flex items-center gap-2">
        <h2 id="an-td-title" className="text-base font-bold">Lái thử theo trạng thái</h2>
        {demo && <DemoBadge />}
      </div>
      <Rows
        rows={[
          ['Đã đăng ký', testDrives?.registered],
          ['Đã xác nhận', testDrives?.confirmed],
          ['Hoàn thành', testDrives?.completed],
          ['Đã hủy', testDrives?.cancelled],
        ]}
      />
    </Card>
  );
}

/** Top 10 CarModel theo luot xem (Req 20.1); server da bo mau co 0 luot xem va xep hoa theo slug. */
export function TopCarModels({ items, demo }: { items: readonly TopCarModel[]; demo?: boolean }) {
  const top = items.slice(0, 10);
  return (
    <Card className="gap-3 p-4" aria-labelledby="an-top-title" role="region">
      <div className="flex items-center gap-2">
        <h2 id="an-top-title" className="text-base font-bold">Top 10 mẫu xe được xem nhiều nhất</h2>
        {demo && <DemoBadge />}
      </div>
      {top.length === 0 ? (
        <p className="text-muted-foreground">Chưa có lượt xem mẫu xe trong khoảng đã chọn.</p>
      ) : (
        <ol className="grid gap-1.5">
          {top.map((m, i) => (
            <li key={m.carModelId ?? `${i}`} className="flex items-baseline justify-between gap-3">
              <span>
                <span className="mr-2 tabular-nums text-muted-foreground">{i + 1}.</span>
                {m.name ?? m.slug ?? '—'}
                {m.containsDemoData && (
                  <span className="ml-2">
                    <DemoBadge />
                  </span>
                )}
              </span>
              <span className="font-semibold tabular-nums">{formatCount(m.views)}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/** Doanh thu, so xe ban, Sales_Order: luon "Khong ho tro trong MVP", khong bao gio hien so (Req 20.7). */
export function SalesNotSupported({ sales }: { sales?: { revenue?: UnsupportedMetric; vehiclesSold?: UnsupportedMetric; salesOrders?: UnsupportedMetric } }) {
  const items: [string, UnsupportedMetric | undefined][] = [
    ['Doanh thu', sales?.revenue],
    ['Số xe bán', sales?.vehiclesSold],
    ['Sales_Order', sales?.salesOrders],
  ];
  return (
    <section aria-label="Chỉ số bán hàng" className="grid gap-3 sm:grid-cols-3">
      {items.map(([name, m]) => (
        <Card key={name} className="gap-1 p-4" data-testid={`sales-${name}`}>
          <h3 className="text-sm font-semibold text-muted-foreground">{name}</h3>
          <p className="font-semibold">{m?.label || MVP_LABEL}</p>
        </Card>
      ))}
    </section>
  );
}
