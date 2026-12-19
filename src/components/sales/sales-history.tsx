import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import type { PaginationMeta } from '@/shared/pagination';
import type { SalesEntryDto } from '@/shared/sales';

interface SalesHistoryProps {
  entries: SalesEntryDto[];
  pagination: PaginationMeta;
  basePath: string;
  searchParams: Record<string, string | string[] | undefined>;
}

export function SalesHistory({ entries, pagination, basePath, searchParams }: SalesHistoryProps) {
  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle>Riwayat penjualan</CardTitle>
        <p className="text-muted-foreground text-sm">
          Catatan yang tersimpan pada tanggal ini.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {entries.length === 0 ? (
          <div className="border-divider bg-muted/30 rounded-2xl border border-dashed px-5 py-10 text-center">
            <p className="text-foreground text-sm font-medium">Belum ada catatan</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Catatan penjualan yang kamu simpan akan muncul di sini.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-divider text-muted-foreground border-b text-left">
                    <th className="pb-3 font-medium">Waktu</th>
                    <th className="pb-3 font-medium">Catatan</th>
                    <th className="pb-3 font-medium">Porsi</th>
                    <th className="pb-3 text-right font-medium">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-divider divide-y">
                  {entries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="text-foreground py-4 align-top font-medium">{entry.timeLabel}</td>
                      <td className="text-muted-foreground py-4 align-top">{entry.note || '—'}</td>
                      <td className="text-muted-foreground py-4 align-top">{entry.quantity}</td>
                      <td className="text-foreground py-4 text-right align-top font-semibold">{entry.amountLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-divider divide-y md:hidden">
              {entries.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="text-foreground text-sm font-medium">{entry.timeLabel}</p>
                    <p className="text-muted-foreground mt-1 text-sm">{entry.note || 'Tanpa catatan'}</p>
                    <p className="text-muted-foreground mt-1 text-xs">{entry.quantity} porsi</p>
                  </div>
                  <p className="text-foreground text-sm font-semibold whitespace-nowrap">{entry.amountLabel}</p>
                </div>
              ))}
            </div>

            <Pagination
              pagination={pagination}
              basePath={basePath}
              searchParams={searchParams}
              itemLabel="catatan"
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
