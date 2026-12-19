import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, ExternalLink, MapPin, Store, UtensilsCrossed } from 'lucide-react';
import { AppHeader } from '@/components/navigation/app-header';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/server/auth/session';
import { getVendorMenuContextOrNull } from '@/server/modules/menus/service';
import { homePathForRole } from '@/shared/routes';

export const metadata: Metadata = {
  title: 'Usaha saya',
  description: 'Kelola profil usaha dan menu jualanmu.',
};

const TABS = [
  { href: '/beranda/usaha', label: 'Profil', active: true },
  { href: '/beranda/usaha/menu', label: 'Menu', active: false },
];

function statusLabel(status: 'pending' | 'approved' | 'suspended') {
  switch (status) {
    case 'approved':
      return { label: 'Profil disetujui', variant: 'success' as const };
    case 'pending':
      return { label: 'Menunggu tinjauan', variant: 'secondary' as const };
    case 'suspended':
      return { label: 'Profil ditangguhkan', variant: 'destructive' as const };
  }
}

export default async function UsahaPage() {
  const user = await requireUser('/beranda/usaha');
  if (user.role !== 'vendor') redirect(homePathForRole(user.role));

  const context = await getVendorMenuContextOrNull(user.id);

  return (
    <div className="bg-background min-h-svh">
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-10">
        <div className="mb-6">
          <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">
            Usaha saya
          </p>
          <h1 className="text-foreground mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Profil usaha
          </h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            Kelola informasi usaha dan menu yang dilihat pelanggan.
          </p>
        </div>

        <div className="mb-6 flex gap-2">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className={
                tab.active
                  ? 'bg-foreground text-background rounded-full px-5 py-2.5 text-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground rounded-full px-5 py-2.5 text-sm font-medium transition-colors'
              }
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {!context ? (
          <Card className="border-dashed p-8 text-center sm:p-12">
            <span className="bg-primary/12 text-primary mx-auto flex size-14 items-center justify-center rounded-2xl">
              <Store className="size-6" />
            </span>
            <h2 className="text-foreground mt-4 text-lg font-bold">Profil usaha belum tersedia</h2>
            <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-relaxed">
              Lengkapi pendaftaran usaha dulu agar kamu bisa mengelola menu dan mulai berjualan.
            </p>
            <Button asChild size="pill" className="mt-5">
              <Link href="/daftar/pedagang/usaha">
                Lengkapi profil usaha
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="space-y-6">
              {context.vendor.status !== 'approved' && (
                <Alert variant={context.vendor.status === 'suspended' ? 'destructive' : 'warning'}>
                  <AlertTitle>
                    {context.vendor.status === 'pending'
                      ? 'Profil masih ditinjau'
                      : 'Profil sedang ditangguhkan'}
                  </AlertTitle>
                  <AlertDescription>
                    {context.vendor.status === 'pending'
                      ? 'Kamu tetap bisa menyiapkan menu sekarang. Menu akan tampil ke pelanggan setelah profil disetujui.'
                      : 'Hubungi admin untuk informasi lebih lanjut. Perubahan menu tidak akan tampil ke pelanggan selama profil ditangguhkan.'}
                  </AlertDescription>
                </Alert>
              )}

              <Card>
                <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
                  <div className="flex items-start gap-4">
                    <div className="bg-muted relative size-16 shrink-0 overflow-hidden rounded-xl">
                      <div className="from-primary/20 via-lime/30 absolute inset-0 bg-gradient-to-br to-transparent" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Store className="text-primary/60 size-6" />
                      </div>
                    </div>
                    <div>
                      <CardTitle className="text-2xl">{context.vendor.name}</CardTitle>
                      <p className="text-muted-foreground mt-1 text-sm">
                        {context.vendor.categoryName ?? 'Kategori belum dipilih'}
                      </p>
                      <Badge variant={statusLabel(context.vendor.status).variant} className="mt-3">
                        {statusLabel(context.vendor.status).label}
                      </Badge>
                    </div>
                  </div>
                  {context.vendor.status === 'approved' && (
                    <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                      <Link href={`/pedagang/${context.vendor.slug}`} target="_blank">
                        Lihat halaman publik
                        <ExternalLink aria-hidden />
                      </Link>
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    <div>
                      <p className="text-foreground text-sm font-medium">Area jualan</p>
                      <p className="text-muted-foreground text-sm">
                        {context.vendor.fixedSpot || context.vendor.operatingArea || 'Belum diisi'}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-foreground text-sm font-medium">Deskripsi singkat</p>
                    <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                      {context.vendor.bio || 'Belum ada deskripsi usaha.'}
                    </p>
                  </div>
                  {context.vendor.status === 'approved' && (
                    <Button asChild variant="outline" size="sm" className="sm:hidden">
                      <Link href={`/pedagang/${context.vendor.slug}`} target="_blank">
                        Lihat halaman publik
                        <ExternalLink aria-hidden />
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
                  <div>
                    <CardTitle>Menu jualan</CardTitle>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {context.items.length} menu · {context.items.filter((item) => item.isAvailableToday).length} tersedia hari ini
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/beranda/usaha/menu">Kelola</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {context.items.length === 0 ? (
                    <div className="border-divider rounded-xl border border-dashed p-5 text-center">
                      <UtensilsCrossed className="text-muted-foreground mx-auto size-5" />
                      <p className="text-foreground mt-3 text-sm font-medium">Belum ada menu</p>
                      <p className="text-muted-foreground mt-1 text-sm">
                        Tambahkan menu agar pelanggan tahu apa yang kamu jual.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-divider divide-y">
                      {context.items.slice(0, 4).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-4 py-3">
                          <div className="min-w-0">
                            <p className="text-foreground truncate text-sm font-medium">{item.name}</p>
                            <p className="text-muted-foreground text-xs">
                              {item.isAvailableToday ? 'Tersedia' : 'Habis hari ini'}
                            </p>
                          </div>
                          <span className="text-foreground text-sm font-semibold whitespace-nowrap">
                            {item.priceLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <Button asChild size="pill" className="mt-4 w-full">
                    <Link href="/beranda/usaha/menu">
                      Kelola menu
                      <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

      <MobileBottomNav role="vendor" />
    </div>
  );
}
