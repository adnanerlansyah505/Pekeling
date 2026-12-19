import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CalendarDays, Download, Store } from 'lucide-react';
import { AppHeader } from '@/components/navigation/app-header';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import { SalesDateNav } from '@/components/sales/sales-date-nav';
import { SalesHistory } from '@/components/sales/sales-history';
import { SalesHourlyChart } from '@/components/sales/sales-hourly-chart';
import { SalesQuickEntry } from '@/components/sales/sales-quick-entry';
import { SalesSummaryCards } from '@/components/sales/sales-summary-cards';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/server/auth/session';
import { getVendorSalesDayOrNull } from '@/server/modules/sales/service';
import { formatWibDateLong, isValidWibDate, todayWib } from '@/shared/format';
import { buildPageHref, parsePageParam } from '@/shared/pagination';
import { homePathForRole } from '@/shared/routes';

export const metadata: Metadata = {
  title: 'Catatan penjualan',
  description: 'Lihat ringkasan penjualan harian dan catat transaksi usahamu.',
};

interface SalesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function sessionLabel(state: 'live' | 'last_known' | 'inactive' | 'closed') {
  switch (state) {
    case 'live':
      return { label: 'Sesi aktif', variant: 'success' as const };
    case 'last_known':
      return { label: 'Terakhir terlihat', variant: 'secondary' as const };
    case 'inactive':
      return { label: 'Sesi tidak aktif', variant: 'secondary' as const };
    case 'closed':
      return { label: 'Sesi berakhir', variant: 'outline' as const };
  }
}

export default async function CatatanPage({ searchParams }: SalesPageProps) {
  const user = await requireUser('/beranda/catatan');
  if (user.role !== 'vendor') redirect(homePathForRole(user.role));

  const params = await searchParams;
  const today = todayWib();
  const rawDate = typeof params.date === 'string' ? params.date : today;
  const date = isValidWibDate(rawDate) && rawDate <= today ? rawDate : today;
  const requestedPage = parsePageParam(params.page);

  if ((typeof params.date === 'string' && params.date !== date) || (!params.date && rawDate !== date)) {
    redirect(buildPageHref('/beranda/catatan', { ...params, date: date === today ? undefined : date }, 1));
  }

  const data = await getVendorSalesDayOrNull(user.id, { date, page: requestedPage });

  if (!data) {
    return (
      <div className="bg-background min-h-svh">
        <AppHeader user={user} />
        <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-10">
          <Card className="border-dashed p-8 text-center sm:p-12">
            <span className="bg-primary/12 text-primary mx-auto flex size-14 items-center justify-center rounded-2xl">
              <Store className="size-6" />
            </span>
            <h1 className="text-foreground mt-4 text-lg font-bold">Profil usaha belum tersedia</h1>
            <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-relaxed">
              Catatan penjualan bisa dipakai setelah profil usaha dibuat.
            </p>
            <Button asChild size="pill" className="mt-5">
              <Link href="/daftar/pedagang/usaha">Lengkapi profil usaha</Link>
            </Button>
          </Card>
        </main>
        <MobileBottomNav role="vendor" />
      </div>
    );
  }

  if (data.pagination.totalItems === 0 && requestedPage > 1) {
    redirect(buildPageHref('/beranda/catatan', { ...params, date: date === today ? undefined : date }, 1));
  }
  if (data.pagination.page !== requestedPage) {
    redirect(buildPageHref('/beranda/catatan', { ...params, date: date === today ? undefined : date }, data.pagination.page));
  }

  const dateLabel = formatWibDateLong(data.date);
  const exportHref = `/api/vendor/sales/export?date=${encodeURIComponent(data.date)}`;
  const session = data.session;

  return (
    <div className="bg-background min-h-svh">
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-10">
        <Link
          href="/beranda"
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm font-medium"
        >
          <ArrowLeft className="size-4" />
          Kembali ke beranda
        </Link>

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">
              Catatan usaha
            </p>
            <h1 className="text-foreground mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Ringkasan hari ini
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
              Catat penjualan dengan cepat, lalu lihat ringkasan harian usahamu.
            </p>
            <div className="text-muted-foreground mt-3 flex items-center gap-2 text-sm">
              <CalendarDays className="size-4" />
              <span>{dateLabel}</span>
              {data.isToday && <Badge variant="success">Hari ini</Badge>}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SalesDateNav date={data.date} today={data.today} />
            <Button asChild variant="outline">
              <a href={exportHref}>
                <Download aria-hidden />
                Ekspor CSV
              </a>
            </Button>
          </div>
        </div>

        {!data.isToday && (
          <Alert variant="warning" className="mb-6">
            <AlertTitle>Melihat catatan tanggal lain</AlertTitle>
            <AlertDescription>
              Form catat penjualan hanya aktif untuk hari ini. Kamu masih bisa melihat dan mengekspor catatan tanggal ini.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6">
          <SalesSummaryCards summary={data.summary} />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6">
              <SalesQuickEntry isToday={data.isToday} todayLabel={dateLabel} />
              <SalesHourlyChart
                hourly={data.hourly}
                busiestHourLabel={data.summary.busiestHourLabel}
                hasSales={data.summary.transactionCount > 0}
              />
              <SalesHistory
                entries={data.entries}
                pagination={data.pagination}
                basePath="/beranda/catatan"
                searchParams={params as Record<string, string | string[] | undefined>}
              />
            </div>

            <div className="space-y-6">
              {/*<Card>
                <CardHeader className="space-y-1">
                  <CardTitle>Status jualan</CardTitle>
                  <p className="text-muted-foreground text-sm">
                    Konteks sesi jualan saat catatan dibuat.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {session ? (
                    <>
                      <Badge variant={sessionLabel(session.state).variant}>
                        {sessionLabel(session.state).label}
                      </Badge>
                      <div>
                        <p className="text-foreground text-sm font-medium">Titik jualan</p>
                        <p className="text-muted-foreground mt-1 text-sm">
                          {session.landmark || 'Belum ada patokan lokasi.'}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="border-divider rounded-xl border border-dashed p-4">
                      <p className="text-foreground text-sm font-medium">Belum ada sesi jualan aktif</p>
                      <p className="text-muted-foreground mt-1 text-sm">
                        Kamu tetap bisa mencatat penjualan. Saat sesi jualan aktif, catatan baru akan dikaitkan ke sesi tersebut.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>*/}

              <Card>
                <CardHeader className="space-y-1">
                  <CardTitle>Privasi catatan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Angka ini dicatat sendiri oleh vendor. Pekeling tidak memproses pembayaran dan tidak menyimpan data pelanggan pada catatan manual.
                  </p>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Ringkasan harian dihitung dari catatan yang tersimpan pada tanggal yang dipilih.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-lime/30">
                <CardContent className="p-5">
                  <p className="text-foreground text-base font-semibold">Butuh salinan catatan?</p>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    Ekspor CSV berisi semua catatan pada tanggal yang sedang dipilih.
                  </p>
                  <Button asChild variant="outline" className="mt-4 w-full">
                    <a href={exportHref}>
                      <Download aria-hidden />
                      Ekspor CSV
                    </a>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <MobileBottomNav role="vendor" />
    </div>
  );
}
