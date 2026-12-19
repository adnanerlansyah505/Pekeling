import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SalesHourBucket } from '@/shared/sales';

interface SalesHourlyChartProps {
  hourly: SalesHourBucket[];
  busiestHourLabel: string;
  hasSales: boolean;
}

/** Compact rupiah for the value shown above each bar (e.g. Rp25rb, Rp1,2jt). */
function compactRupiah(value: number): string {
  const rounded = Math.round(value);
  if (rounded >= 1_000_000) {
    const millions = rounded / 1_000_000;
    const digits = millions < 10 ? 1 : 0;
    return `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }).format(millions)}jt`;
  }
  if (rounded >= 1_000) {
    const thousands = rounded / 1_000;
    const digits = thousands < 10 ? 1 : 0;
    return `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }).format(thousands)}rb`;
  }
  return `Rp${rounded}`;
}

export function SalesHourlyChart({ hourly, busiestHourLabel, hasSales }: SalesHourlyChartProps) {
  const maxRevenue = Math.max(...hourly.map((bucket) => bucket.revenue), 0);
  const visible = hourly.filter((bucket) => bucket.hour >= 6 && bucket.hour <= 21);
  const hasOutsideData = hourly.some(
    (bucket) => (bucket.hour < 6 || bucket.hour > 21) && (bucket.revenue > 0 || bucket.transactionCount > 0),
  );
  const buckets = hasOutsideData
    ? hourly.filter((bucket) => bucket.revenue > 0 || bucket.transactionCount > 0 || (bucket.hour >= 6 && bucket.hour <= 21))
    : visible.length > 0
      ? visible
      : hourly.slice(6, 22);

  return (
    <Card>
      <CardHeader className="space-y-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Ramainya hari ini</CardTitle>
            <p className="text-muted-foreground mt-1 text-sm">
              Pendapatan tercatat per jam (WIB).
            </p>
          </div>
          <div className="bg-muted rounded-xl px-3 py-2">
            <p className="text-muted-foreground text-xs font-medium">Jam tersibuk</p>
            <p className="text-foreground text-sm font-semibold">{busiestHourLabel}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!hasSales ? (
          <div className="border-divider bg-muted/30 rounded-2xl border border-dashed px-5 py-10 text-center">
            <p className="text-foreground text-sm font-medium">Belum ada catatan penjualan</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Catatan yang kamu simpan akan membentuk grafik jam ramai di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto pb-1">
              <div className="flex min-w-[38rem] items-end gap-1.5 sm:gap-2">
                {buckets.map((bucket) => {
                  const height =
                    maxRevenue > 0
                      ? Math.max((bucket.revenue / maxRevenue) * 100, bucket.revenue > 0 ? 8 : 0)
                      : 0;
                  const isBusiest = busiestHourLabel.startsWith(`${String(bucket.hour).padStart(2, '0')}.00`);
                  const hourLabel = String(bucket.hour).padStart(2, '0');

                  return (
                    <div key={bucket.hour} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                      <span
                        className="text-foreground flex h-4 items-end text-[10px] leading-none font-medium tabular-nums"
                        aria-hidden={bucket.revenue === 0}
                      >
                        {bucket.revenue > 0 ? compactRupiah(bucket.revenue) : ''}
                      </span>
                      <div className="flex h-40 w-full items-end">
                        <div
                          className={[
                            'w-full rounded-t-lg transition-[height]',
                            isBusiest ? 'bg-primary' : 'bg-primary/30',
                          ].join(' ')}
                          style={{ height: `${height}%` }}
                          title={`${hourLabel}.00: Rp${bucket.revenue.toLocaleString('id-ID')}`}
                          aria-label={`Jam ${hourLabel}.00 pendapatan Rp${bucket.revenue.toLocaleString('id-ID')}`}
                        />
                      </div>
                      <span className="text-muted-foreground text-[10px] sm:text-xs">{hourLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-muted-foreground text-xs">
              Angka di atas batang adalah nominal pendapatan pada jam tersebut. Batang lebih tinggi
              berarti nominalnya lebih besar.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
