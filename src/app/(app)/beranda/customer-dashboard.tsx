import Link from 'next/link';
import { ArrowRight, CheckCircle2, Heart, MapPin, Search, Settings, ShieldCheck } from 'lucide-react';
import { AppHeader } from '@/components/navigation/app-header';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatPhone } from '@/shared/phone';
import type { PublicUser } from '@/shared/types';

const STEPS = [
  {
    icon: MapPin,
    title: 'Tentukan lokasi',
    description: 'Pakai lokasi saat ini atau pilih kelurahan di sekitar Cikarang Utara.',
  },
  {
    icon: Search,
    title: 'Cek pedagang terdekat',
    description: 'Lihat pedagang yang sedang berjualan beserta usia lokasinya.',
  },
  {
    icon: CheckCircle2,
    title: 'Temu langsung',
    description: 'Buka detail pedagang, lihat menu, lalu datang ke titiknya.',
  },
];

export function CustomerDashboard({ user }: { user: PublicUser }) {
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

  return (
    <div className="bg-background min-h-svh">
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-8">
        <div className="mb-6 sm:mb-8">
          <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">
            Beranda Pembeli
          </p>
          <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                {greeting}, {user.name}.
              </h1>
              <p className="text-muted-foreground mt-2 text-sm">
                Jajanan keliling di sekitarmu, tinggal cari dan temukan.
              </p>
            </div>
            <p className="text-muted-foreground hidden text-sm sm:block">{dateStr}</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-5 sm:space-y-6">
            <section className="bg-lime/40 rounded-3xl p-5 sm:p-6 lg:p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1">
                  <Badge variant="outline" className="bg-background/80 mb-4">
                    <span className="bg-success size-1.5 rounded-full" />
                    Siap jelajah
                  </Badge>
                  <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                    Jajanan dekat, gampang ditemukan.
                  </h2>
                  <p className="text-muted-foreground mt-3 max-w-sm text-sm leading-relaxed">
                    Lihat pedagang yang sedang berjualan di sekitarmu, cek menu, lalu langsung
                    menemui mereka.
                  </p>
                </div>

                <div className="hidden lg:block lg:w-64">
                  <p className="text-muted-foreground mb-3 text-xs font-bold tracking-wider uppercase">
                    Dari lokasi ke jajanan
                  </p>
                  <ol className="space-y-2">
                    {STEPS.map((step) => (
                      <li
                        key={step.title}
                        className="text-foreground flex items-center gap-3 text-sm"
                      >
                        <step.icon className="text-primary size-4 shrink-0" />
                        {step.title}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <Button asChild size="pill" className="mt-5 w-full sm:mt-6">
                <Link href="/cari">
                  Cari pedagang di sekitarmu
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            </section>

            <Card>
              <CardContent className="p-5 sm:p-6">
                <div>
                  <h2 className="text-foreground text-lg font-bold">Cara menemukan pedagang</h2>
                  <p className="text-muted-foreground mt-0.5 text-sm">
                    Tiga langkah singkat sebelum kamu berangkat.
                  </p>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  {STEPS.map((step) => (
                    <div key={step.title} className="space-y-2">
                      <span className="bg-primary/12 text-primary flex size-9 items-center justify-center rounded-lg">
                        <step.icon className="size-4" />
                      </span>
                      <p className="text-foreground text-sm font-semibold">{step.title}</p>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-foreground text-lg font-bold">Akun kamu</h2>
                    <p className="text-muted-foreground mt-0.5 text-sm">
                      Kelola nomor HP dan keamanan akun.
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/pengaturan">Kelola</Link>
                  </Button>
                </div>

                <div className="divide-divider mt-4 divide-y">
                  <div className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="text-muted-foreground">Nama</span>
                    <span className="text-foreground font-medium">{user.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="text-muted-foreground">Nomor HP</span>
                    <span className="text-foreground truncate font-medium">
                      {formatPhone(user.phone)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="text-muted-foreground">Status nomor</span>
                    <Badge variant={user.phoneVerified ? 'success' : 'outline'}>
                      {user.phoneVerified ? 'Terverifikasi' : 'Belum diverifikasi'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-foreground text-lg font-bold">Pintasan</h2>
                <div className="mt-4 space-y-3">
                  <Link
                    href="/cari"
                    className="border-border hover:bg-accent flex items-center gap-3 rounded-xl border p-3 transition-colors"
                  >
                    <span className="bg-primary/12 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <Search className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-foreground block text-sm font-semibold">
                        Jelajah peta
                      </span>
                      <span className="text-muted-foreground block text-xs">
                        Lihat pedagang di sekitar
                      </span>
                    </span>
                    <ArrowRight className="text-muted-foreground size-4 shrink-0" />
                  </Link>

                  <Link
                    href="/favorit"
                    className="border-border hover:bg-accent flex items-center gap-3 rounded-xl border p-3 transition-colors"
                  >
                    <span className="bg-primary/12 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <Heart className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-foreground block text-sm font-semibold">
                        Pedagang favorit
                      </span>
                      <span className="text-muted-foreground block text-xs">
                        Simpan dan pantau statusnya
                      </span>
                    </span>
                    <ArrowRight className="text-muted-foreground size-4 shrink-0" />
                  </Link>

                  <Link
                    href="/pengaturan"
                    className="border-border hover:bg-accent flex items-center gap-3 rounded-xl border p-3 transition-colors"
                  >
                    <span className="bg-primary/12 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <Settings className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-foreground block text-sm font-semibold">
                        Pengaturan akun
                      </span>
                      <span className="text-muted-foreground block text-xs">
                        Password dan keamanan
                      </span>
                    </span>
                    <ArrowRight className="text-muted-foreground size-4 shrink-0" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            {!user.phoneVerified ? (
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start gap-3">
                    <span className="bg-warning/20 text-warning-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <ShieldCheck className="size-4" />
                    </span>
                    <div>
                      <h2 className="text-foreground text-sm font-bold">Verifikasi nomor HP</h2>
                      <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                        Verifikasi agar akunmu lebih aman dan mudah dipulihkan.
                      </p>
                      <Link
                        href={`/kirim-ulang-verifikasi?phone=${encodeURIComponent(user.phone)}`}
                        className="text-primary hover:text-primary/80 mt-3 inline-flex items-center gap-1 text-sm font-medium"
                      >
                        Kirim kode OTP
                        <ArrowRight className="size-4" />
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            <div className="bg-lime/40 rounded-3xl p-6">
              <h2 className="text-foreground text-lg leading-snug font-bold">
                Lokasi dipakai saat mencari.
              </h2>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                Kami hanya memakai lokasi untuk menampilkan pedagang di sekitarmu. Usia lokasi
                selalu ditampilkan supaya kamu tahu seberapa baru posisinya.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <MobileBottomNav role="customer" />
    </div>
  );
}
