import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, MapPin, Smartphone, Store, UtensilsCrossed } from 'lucide-react';
import { AppHeader } from '@/components/navigation/app-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import type { MenuItemDto } from '@/shared/menu';
import type { PublicUser } from '@/shared/types';

interface VendorDashboardProps {
  user: PublicUser;
  vendor: {
    name: string;
    slug: string;
    status: 'pending' | 'approved' | 'suspended';
    categoryName: string | null;
    operatingArea: string | null;
    fixedSpot: string | null;
  } | null;
  menuItems: MenuItemDto[];
  todaySales: {
    revenueLabel: string;
    transactionCount: number;
    quantityTotal: number;
  } | null;
  sellingSession: {
    active: {
      id: string;
      state: 'live' | 'last_known' | 'inactive' | 'closed';
      ageSeconds: number;
      landmark: string | null;
      startedAt: string;
    } | null;
  } | null;
}

const STEPS = [
  { number: '01', text: 'Konfirmasi titik lokasimu' },
  { number: '02', text: 'Cek menu hari ini' },
  { number: '03', text: 'Biarkan Mode Jualan terbuka' },
];

const CHECKLIST = [
  {
    icon: MapPin,
    title: 'Pastikan titik lokasimu',
    description: 'Pilih patokan yang mudah ditemukan.',
  },
  {
    icon: Store,
    title: 'Cek menu yang tersedia',
    description: 'Menu bisa dipilih saat konfirmasi.',
  },
  {
    icon: Smartphone,
    title: 'Siapkan daya ponsel',
    description: 'Bawa power bank untuk sesi panjang.',
  },
];

function statusBadge(status: VendorDashboardProps['vendor'] extends infer T
  ? T extends { status: infer S }
    ? S
    : never
  : never) {
  switch (status) {
    case 'approved':
      return { label: 'Profil disetujui', variant: 'success' as const, icon: CheckCircle2 };
    case 'pending':
      return { label: 'Menunggu tinjauan', variant: 'secondary' as const, icon: Clock };
    case 'suspended':
      return { label: 'Profil ditangguhkan', variant: 'destructive' as const, icon: Clock };
  }
}

export function VendorDashboard({ user, vendor, menuItems, todaySales, sellingSession }: VendorDashboardProps) {
  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 11
      ? 'Selamat pagi'
      : hour < 15
        ? 'Selamat siang'
        : hour < 18
          ? 'Selamat sore'
          : 'Selamat malam';

  const dateStr = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const vendorName = vendor?.name ?? user.name;
  const categoryLabel = vendor?.categoryName ?? 'Usaha kuliner';
  const areaLabel = vendor?.fixedSpot || vendor?.operatingArea || 'Area jualan belum diisi';
  const status = vendor ? statusBadge(vendor.status) : null;
  const previewItems = menuItems.slice(0, 2);

  return (
    <div className="bg-background min-h-svh">
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-8">
        <div className="mb-6 sm:mb-8">
          <div className="hidden sm:block">
            <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">
              Beranda Pedagang
            </p>
            <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                  {greeting}, {user.name}.
                </h1>
                <p className="text-muted-foreground mt-2 text-sm">
                  Siapkan daganganmu. Pelanggan di sekitar siap menemukanmu.
                </p>
              </div>
              <p className="text-muted-foreground text-sm">{dateStr}</p>
            </div>
          </div>

          <div className="lg:hidden">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-foreground text-3xl leading-tight font-bold tracking-tight">
                {greeting},
                <br />
                {user.name}.
              </h1>
              <div className="bg-muted relative size-16 shrink-0 overflow-hidden rounded-xl">
                <div className="from-primary/20 via-lime/30 absolute inset-0 bg-gradient-to-br to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Store className="text-primary/60 size-6" />
                </div>
              </div>
            </div>
            <div className="mt-3">
              <p className="text-foreground font-semibold">{vendorName}</p>
              {status ? (
                <p className="text-primary mt-1 flex items-center gap-1 text-sm font-medium">
                  <status.icon className="size-4" />
                  {status.label}
                </p>
              ) : (
                <p className="text-muted-foreground mt-1 text-sm">Profil usaha belum lengkap</p>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-5 sm:space-y-6">
            <div className="bg-lime/40 rounded-3xl p-5 sm:p-6 lg:p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1">
                  <Badge variant={sellingSession?.active ? (sellingSession.active.state === 'live' ? 'success' : 'secondary') : 'outline'} className="bg-background/80 mb-4">
                    <span className={`size-1.5 rounded-full ${sellingSession?.active ? (sellingSession.active.state === 'live' ? 'bg-success' : 'bg-warning') : 'bg-warning'}`} />
                    {sellingSession?.active
                      ? sellingSession.active.state === 'live'
                        ? 'Sedang jualan'
                        : sellingSession.active.state === 'last_known'
                          ? 'Terakhir terlihat'
                          : 'Sesi tidak aktif'
                      : 'Belum buka'}
                  </Badge>
                  <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                    {sellingSession?.active ? 'Mode jualan sedang aktif' : 'Siap ketemu pelanggan?'}
                  </h2>
                  <p className="text-muted-foreground mt-3 max-w-sm text-sm leading-relaxed">
                    {sellingSession?.active
                      ? sellingSession.active.state === 'live'
                        ? `Lokasimu sedang tampil di peta. ${sellingSession.active.landmark ? `Patokan: ${sellingSession.active.landmark}.` : 'Perbarui patokan agar mudah ditemukan.'}`
                        : 'Sesi masih terbuka, tetapi lokasi belum diperbarui. Buka Mode Jualan untuk mengirim lokasi lagi.'
                      : 'Lokasimu belum tampil di peta.'}
                    {!sellingSession?.active && (
                      <>
                        <br />
                        Mulai saat daganganmu sudah siap.
                      </>
                    )}
                  </p>
                </div>
                <div className="hidden lg:block lg:w-64">
                  <p className="text-muted-foreground mb-3 text-xs font-bold tracking-wider uppercase">
                    Dari gerobak ke pelanggan
                  </p>
                  <ol className="space-y-2">
                    {STEPS.map((step) => (
                      <li key={step.number} className="text-foreground flex items-center gap-3 text-sm">
                        <span className="text-muted-foreground font-medium">{step.number}</span>
                        {step.text}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
              <Link
                href="/beranda/jualan"
                className="bg-primary text-primary-foreground hover:bg-primary/90 mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-colors sm:mt-6 lg:mt-6"
              >
                {sellingSession?.active ? 'Buka Mode Jualan' : 'Mulai Jualan'}
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <Card className="lg:hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-foreground text-lg font-bold">
                      {todaySales && todaySales.transactionCount > 0 ? 'Ringkasan hari ini' : 'Hari ini belum mulai.'}
                    </h3>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {todaySales && todaySales.transactionCount > 0
                        ? `${todaySales.transactionCount} transaksi tercatat`
                        : 'Belum ada catatan penjualan'}
                    </p>
                  </div>
                  <Link href="/beranda/catatan" className="text-primary hover:text-primary/80 text-sm font-medium">
                    Catatan
                  </Link>
                </div>
                <div className="mt-4 flex gap-8">
                  <div>
                    <p className="text-foreground text-2xl font-bold">{todaySales?.revenueLabel ?? 'Rp0'}</p>
                    <p className="text-muted-foreground mt-1 text-xs">Pendapatan tercatat</p>
                  </div>
                  <div>
                    <p className="text-foreground text-2xl font-bold">{todaySales?.quantityTotal ?? 0} porsi</p>
                    <p className="text-muted-foreground mt-1 text-xs">Porsi terjual</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-foreground text-lg font-bold">Menu jualanmu</h3>
                    <p className="text-muted-foreground mt-0.5 text-sm">
                      Pilih ketersediaan saat mulai jualan.
                    </p>
                  </div>
                  <Link
                    href="/beranda/usaha/menu"
                    className="text-primary hover:text-primary/80 flex shrink-0 items-center gap-1 text-sm font-medium"
                  >
                    Kelola
                    <ArrowRight className="size-4" />
                  </Link>
                </div>

                {previewItems.length === 0 ? (
                  <div className="border-divider rounded-xl border border-dashed p-5 text-center">
                    <UtensilsCrossed className="text-muted-foreground mx-auto size-5" />
                    <p className="text-foreground mt-3 text-sm font-medium">Belum ada menu</p>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Tambahkan menu agar pelanggan tahu apa yang kamu jual.
                    </p>
                    <Link
                      href="/beranda/usaha/menu"
                      className="text-primary hover:text-primary/80 mt-3 inline-flex items-center gap-1 text-sm font-medium"
                    >
                      Tambah menu
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="divide-divider divide-y">
                    {previewItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-4 py-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-foreground font-semibold">{item.name}</p>
                            {!item.isAvailableToday && (
                              <Badge variant="secondary" className="text-[10px]">
                                Habis
                              </Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground mt-0.5 text-xs">
                            {item.isAvailableToday ? 'Tersedia hari ini' : 'Habis hari ini'}
                          </p>
                        </div>
                        <span className="text-foreground font-semibold whitespace-nowrap">
                          {item.priceLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="hidden lg:block">
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-foreground text-lg font-bold">
                      {todaySales && todaySales.transactionCount > 0 ? 'Ringkasan hari ini' : 'Hari ini belum mulai.'}
                    </h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {todaySales && todaySales.transactionCount > 0
                        ? `${todaySales.transactionCount} transaksi tercatat hari ini.`
                        : 'Ringkasan akan terisi setelah kamu mencatat penjualan.'}
                    </p>
                  </div>
                  <Link
                    href="/beranda/catatan"
                    className="text-primary hover:text-primary/80 flex shrink-0 items-center gap-1 text-sm font-medium"
                  >
                    Lihat catatan
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
                <div className="mt-6 flex flex-wrap gap-8">
                  <div>
                    <p className="text-foreground text-3xl font-bold">{todaySales?.revenueLabel ?? 'Rp0'}</p>
                    <p className="text-muted-foreground mt-1 text-sm">Pendapatan tercatat</p>
                  </div>
                  <div>
                    <p className="text-foreground text-3xl font-bold">{todaySales?.quantityTotal ?? 0} porsi</p>
                    <p className="text-muted-foreground mt-1 text-sm">Porsi terjual</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="bg-lime/40 rounded-3xl p-5 lg:hidden">
              <div className="flex items-center gap-3">
                <Smartphone className="text-foreground size-5" />
                <h3 className="text-foreground text-lg font-bold">Satu hal penting</h3>
              </div>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                Mode Jualan perlu tetap terbuka dan layar menyala. Untuk sesi panjang, siapkan power
                bank.
              </p>
              <Link
                href="/#faq"
                className="text-primary hover:text-primary/80 mt-4 inline-flex items-center gap-1 text-sm font-medium"
              >
                Baca panduan
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>

          <div className="hidden space-y-6 lg:block">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="bg-muted relative size-16 shrink-0 overflow-hidden rounded-xl">
                    <div className="from-primary/20 via-lime/30 absolute inset-0 bg-gradient-to-br to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Store className="text-primary/60 size-6" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-foreground text-lg font-bold">{vendorName}</h3>
                    <p className="text-muted-foreground text-sm">{categoryLabel}</p>
                    {status && (
                      <Badge variant={status.variant} className="mt-2">
                        <status.icon className="size-3" />
                        {status.label}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="border-divider mt-4 space-y-3 border-t pt-4">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="text-muted-foreground size-4" />
                    <span className="text-muted-foreground">{areaLabel}</span>
                  </div>
                  <Link
                    href="/beranda/usaha"
                    className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-medium"
                  >
                    Lihat profil usaha
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="text-foreground text-lg font-bold">Sebelum mulai</h3>
                <div className="mt-4 space-y-4">
                  {CHECKLIST.map((item, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <span className="bg-primary/12 text-primary mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
                        <item.icon className="size-4" />
                      </span>
                      <div>
                        <p className="text-foreground text-sm font-semibold">{item.title}</p>
                        <p className="text-muted-foreground mt-0.5 text-sm">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="bg-lime/40 rounded-3xl p-6">
              <h3 className="text-foreground text-lg leading-snug font-bold">
                Tetap terbuka,
                <br />
                tetap mudah ditemukan.
              </h3>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                Lokasi diperbarui saat Mode Jualan terbuka dan layar menyala. Jika aplikasi ditutup,
                lokasi tidak terus dilacak.
              </p>
              <Link
                href="/#faq"
                className="text-primary hover:text-primary/80 mt-4 inline-flex items-center gap-1 text-sm font-medium"
              >
                Baca panduan Mode Jualan
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-divider hidden border-t py-6 lg:block">
        <div className="mx-auto flex w-full max-w-[81rem] items-center justify-between px-6 text-xs">
          <p className="text-muted-foreground">
            © 2026 Pekeling · Pedagang keliling, lebih mudah ditemukan.
          </p>
          <p className="text-muted-foreground">Tampilan contoh · status sebelum mulai jualan</p>
        </div>
      </footer>

      <MobileBottomNav role="vendor" />
    </div>
  );
}
