import Link from 'next/link';
import { ArrowUpRight, ChevronRight, Crosshair, MapPin, Navigation, Search } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { PublicHeaderActions } from '@/components/navigation/public-header-actions';
import { Button } from '@/components/ui/button';
import { getPublicSessionUser } from '@/server/auth/session';

// Design frames are 1440px wide with 96px horizontal padding => 1248px content.
// 81rem = 1296px, minus 2x24px padding = 1248px content at a 1440px viewport.
const CONTAINER = 'mx-auto w-full max-w-[81rem] px-6';

const INK = 'text-foreground';
const MUTED = 'text-muted-foreground';
const EYEBROW = 'text-xs font-bold tracking-[0.2em] uppercase';

const NAV_LINKS = [
  { label: 'Cara kerja', href: '#cara-kerja' },
  { label: 'Untuk pedagang', href: '#pedagang' },
  { label: 'FAQ', href: '#faq' },
];

const CATEGORIES = ['Siomay & batagor', 'Bakso & Mie Ayam', 'Es & minuman', 'Kue & camilan'];

const STEPS = [
  {
    number: '01',
    title: 'Tentukan lokasimu',
    description:
      'Gunakan lokasi saat ini, pilih kelurahan, atau geser pin ke area yang ingin kamu lihat.',
  },
  {
    number: '02',
    title: 'Temukan yang dekat',
    description:
      'Lihat pedagang yang sedang berjualan. Cek menu, jarak, dan kapan lokasinya diperbarui.',
  },
  {
    number: '03',
    title: 'Datangi, lalu nikmati',
    description:
      'Buka petunjuk arah dan temui pedagangnya langsung. Tanpa checkout atau biaya aplikasi.',
  },
];

const VENDOR_STEPS = [
  'Daftarkan usaha dan tunggu persetujuan.',
  'Tekan Mulai Jualan, lalu cek titik lokasi.',
  'Biarkan Mode Jualan tetap terbuka.',
];

const STATUS_CARDS = [
  {
    dot: 'bg-lime',
    label: 'Lokasi terkini',
    description: 'Diperbarui kurang dari 2 menit lalu. Cocok untuk mulai mencari pedagang.',
  },
  {
    dot: 'bg-stale',
    label: 'Lokasi terakhir',
    description: 'Diperbarui 2-15 menit lalu. Pedagang mungkin sudah bergeser.',
  },
  {
    dot: 'bg-inactive',
    label: 'Tidak aktif',
    description: 'Lebih dari 15 menit tanpa pembaruan. Jangan anggap lokasinya masih terkini.',
  },
];

const FAQS = [
  {
    question: 'Apakah Pekeling gratis?',
    answer: 'Ya. Pelanggan dan pedagang dapat menggunakan Pekeling tanpa biaya aplikasi.',
  },
  {
    question: 'Harus mengunduh aplikasi?',
    answer: 'Tidak. Buka langsung lewat browser. Kamu juga bisa menambahkannya ke layar utama.',
  },
  {
    question: 'Bisa pesan dan bayar di Pekeling?',
    answer:
      'Belum. Pekeling membantu menemukan pedagang. Pembelian dan pembayaran dilakukan langsung dengan pedagang.',
  },
  {
    question: 'Apakah lokasi selalu diperbarui?',
    answer:
      'Tidak. Lokasi pedagang diperbarui saat aplikasi terbuka dan layar menyala. Selalu cek waktu pembaruan lokasinya.',
  },
  {
    question: 'Sudah tersedia di daerah mana?',
    answer:
      'Pilot Pekeling dimulai di Kecamatan Cikarang Utara, Kabupaten Bekasi. Ketersediaan pedagang mengikuti area pilot kota.',
  },
];

function MapMockup() {
  return (
    <div className="w-full">
      <div className="bg-map-bg border-map-border relative w-full overflow-hidden rounded-[32px] border p-4 shadow-lg">
        <div className="bg-card flex items-center justify-between rounded-full px-5 py-3 text-sm shadow-sm">
          <span className={`flex items-center gap-2 font-medium ${INK}`}>
            <Search className="size-4" />
            Sekitar kamu
          </span>
          <span className={`flex items-center gap-1 text-xs ${MUTED}`}>
            <Navigation className="size-3.5" />1 km
          </span>
        </div>

        <div className="bg-map-bg relative mt-4 h-72 overflow-hidden rounded-2xl">
          <div className="absolute inset-0 opacity-70">
            <div className="bg-map-road absolute top-6 left-0 h-3 w-full" />
            <div className="bg-map-block absolute top-32 left-0 h-5 w-full" />
            <div className="bg-map-road absolute top-52 left-0 h-2.5 w-full" />
            <div className="bg-map-road absolute top-0 left-16 h-full w-3" />
            <div className="bg-map-block absolute top-0 right-20 h-full w-4" />
            <div className="bg-map-block absolute top-10 left-40 h-14 w-20 rounded-lg" />
            <div className="bg-map-block absolute right-10 bottom-8 h-16 w-24 rounded-lg" />
          </div>

          <span className="bg-map-pin text-on-dark absolute top-10 left-8 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm">
            Bakso keliling
          </span>
          <span className="border-map-border bg-card text-foreground absolute top-28 right-8 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm">
            Es &amp; minuman
          </span>
          <span className="bg-foreground text-on-dark absolute bottom-24 left-16 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-md">
            <MapPin className="size-3.5" />
            Siomay Pak Asep
          </span>
        </div>

        <div className="bg-card relative mx-auto -mt-10 w-[88%] rounded-2xl p-4 shadow-xl">
          <div className={`mb-2 flex items-center gap-2 text-[10px] font-bold ${INK}`}>
            <span className="bg-lime rounded-full px-2 py-0.5">TERKINI</span>
            <span className={MUTED}>Diperbarui 30 dtk lalu</span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={`font-bold ${INK}`}>Siomay Pak Asep</p>
              <p className={`mt-0.5 text-xs ${MUTED}`}>±250 m · Siomay &amp; batagor</p>
            </div>
            <span className="text-primary flex shrink-0 items-center gap-0.5 text-xs font-semibold">
              Lihat detail <ArrowUpRight className="size-3.5" />
            </span>
          </div>
          <p className={`border-divider mt-3 border-t pt-2 text-[10px] ${MUTED}`}>
            Siomay lengkap · Bakso pentol · Pedagang aktif
          </p>
        </div>
      </div>
    </div>
  );
}

function PhoneMockup() {
  return (
    <div className="bg-vendor-screen w-full max-w-[479px] rounded-[40px] px-10 pt-8 pb-8 shadow-xl">
      <div className="mb-8 flex items-center justify-between">
        <span className="text-on-dark text-lg font-bold">Pekeling</span>
        <span className="bg-vendor-surface text-lime flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold">
          <Crosshair className="size-3" />
          LOKASI TERKINI
        </span>
      </div>

      <div className="text-center">
        <p className="text-on-dark-muted text-sm">Kamu sedang berjualan</p>
        <p className="text-on-dark mt-2 text-6xl leading-none font-bold tracking-tight">12:48</p>
        <p className="text-on-dark-muted mt-2 text-sm">Durasi sesi 01 jam 24 menit</p>
      </div>

      <div className="bg-vendor-surface-raised mt-8 rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <MapPin className="text-lime mt-0.5 size-5 shrink-0" />
          <div>
            <p className="text-on-dark text-base font-semibold">Di depan gerbang perumahan</p>
            <p className="text-on-dark-muted mt-1.5 text-xs">Lokasi diperbarui 30 detik lalu</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="border-on-dark-muted text-on-dark rounded-full border px-6 py-3 text-sm font-semibold">
          Saya Pindah
        </span>
        <span className="bg-warning text-foreground rounded-full px-6 py-3 text-sm font-bold">
          Tutup Jualan
        </span>
      </div>
    </div>
  );
}

export default async function LandingPage() {
  const user = await getPublicSessionUser();

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <header className="border-border/60 bg-background/90 sticky top-0 z-20 border-b backdrop-blur">
        <div className={`${CONTAINER} flex h-20 items-center justify-between gap-6`}>
          <Logo />

          <nav className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`text-muted-foreground hover:text-foreground text-sm font-medium transition-colors`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            <PublicHeaderActions
              user={user}
              logoutRedirect="/"
              showVendorCta={false}
              showSearchCta
            />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section
          className={`${CONTAINER} grid items-center gap-12 py-16 lg:grid-cols-2 lg:gap-16 lg:py-20`}
        >
          <div>
            <p className={`mb-5 ${EYEBROW} ${INK}`}>Mulai dari Cikarang Utara</p>
            <h1 className={`text-5xl leading-[1.08] font-bold tracking-tight ${INK} sm:text-6xl`}>
              Jajanan keliling, sekarang ketemu.
            </h1>
            <p className={`mt-6 max-w-lg text-lg leading-relaxed ${MUTED}`}>
              Cari pedagang yang sedang berjualan di sekitarmu. Lihat lokasi terakhirnya, cek menu,
              lalu temu langsung.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="bg-foreground text-on-dark hover:bg-primary" size="pill">
                <Link href="/cari">
                  Cari Pedagang
                  <ArrowUpRight />
                </Link>
              </Button>
              <Button
                asChild
                size="pill"
                className="border-foreground bg-card text-foreground hover:bg-card border"
              >
                <Link href="#pedagang">Saya Pedagang</Link>
              </Button>
            </div>

            <p className={`mt-4 text-xs ${MUTED}`}>Gratis untuk semua. Langsung lewat browser.</p>
          </div>

          <MapMockup />
        </section>

        {/* Category strip */}
        <section className="bg-lime py-12">
          <div className={CONTAINER}>
            <p className={`mb-8 ${EYEBROW} ${INK}`}>Yang kamu cari, mungkin sudah dekat.</p>
            <div className="grid grid-cols-2 gap-4 sm:flex sm:justify-between sm:gap-4">
              {CATEGORIES.map((category) => (
                <div key={category} className={`text-xl font-bold ${INK} sm:text-3xl`}>
                  {category}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works — left-aligned heading, 3 full-width columns */}
        <section id="cara-kerja" className={`${CONTAINER} py-[5.5rem]`}>
          <p className={`${EYEBROW} text-muted-foreground`}>Untuk pelanggan</p>
          <h2
            className={`mt-4 max-w-[620px] text-4xl leading-[1.15] font-bold tracking-tight ${INK}`}
          >
            Lagi ingin jajan?
            <br />
            Temukan dalam tiga langkah.
          </h2>

          <div className="mt-28 grid grid-cols-1 gap-14 md:grid-cols-3 md:gap-10">
            {STEPS.map((step) => (
              <div key={step.number}>
                <p className="text-map-border mb-6 text-4xl font-bold">{step.number}</p>
                <h3 className={`mb-3 text-lg font-bold ${INK}`}>{step.title}</h3>
                <p className={`max-w-[300px] text-sm leading-relaxed ${MUTED}`}>
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* For vendors — phone left, copy right */}
        <section id="pedagang" className="bg-vendor-section py-[5.5rem]">
          <div
            className={`${CONTAINER} grid items-start gap-16 lg:grid-cols-[479px_1fr] lg:gap-[92px]`}
          >
            <div>
              <PhoneMockup />
            </div>

            <div>
              <p className={`${EYEBROW} ${INK}`}>Untuk pedagang</p>
              <h2
                className={`mt-4 max-w-[600px] text-4xl leading-[1.15] font-bold tracking-tight ${INK}`}
              >
                Biar pelanggan tahu
                <br />
                kamu ada di mana.
              </h2>
              <p className={`mt-6 max-w-xl text-base leading-relaxed ${MUTED}`}>
                Tidak perlu mengabari satu per satu. Mulai jualan, konfirmasi lokasi, dan biarkan
                pelanggan menemukanmu.
              </p>

              <div className="mt-8 space-y-3">
                {VENDOR_STEPS.map((step, index) => (
                  <p key={step} className={`text-sm ${MUTED}`}>
                    <span className={`mr-2 font-bold ${INK}`}>0{index + 1}</span>
                    {step}
                  </p>
                ))}
              </div>

              <Button
                asChild
                className="bg-foreground text-on-dark hover:bg-primary mt-8"
                size="pill"
              >
                <Link href="/daftar">
                  Saya Pedagang
                  <ArrowUpRight />
                </Link>
              </Button>
              <p className={`mt-4 text-xs ${MUTED}`}>
                Layar perlu menyala agar lokasi terus diperbarui. Untuk sesi panjang, siapkan power
                bank.
              </p>
            </div>
          </div>
        </section>

        {/* Location freshness */}
        <section className="bg-faq-bg py-[5.5rem]">
          <div className={CONTAINER}>
            <p className={`${EYEBROW} text-muted-foreground`}>Lokasi yang jujur</p>
            <h2 className={`mt-4 text-4xl leading-[1.15] font-bold tracking-tight ${INK}`}>
              Tahu dekatnya. Tahu kapan diperbarui.
            </h2>
            <p className={`mt-4 max-w-2xl leading-relaxed ${MUTED}`}>
              Pedagang terus bergerak. Karena itu, Pekeling menampilkan usia lokasi, bukan
              menjanjikan pelacakan tanpa henti.
            </p>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {STATUS_CARDS.map((card) => (
                <div key={card.label} className="border-divider bg-card rounded-2xl border p-6">
                  <span className={`mb-4 block size-3 rounded-full ${card.dot}`} />
                  <h3 className={`mb-2 font-bold ${INK}`}>{card.label}</h3>
                  <p className={`text-sm leading-relaxed ${MUTED}`}>{card.description}</p>
                </div>
              ))}
            </div>

            <p className={`mt-8 text-xs ${MUTED}`}>
              Hanya posisi terakhir yang ditampilkan kepada pelanggan, bukan riwayat perjalanan
              pedagang.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className={`${CONTAINER} grid gap-12 py-[5.5rem] lg:grid-cols-12 lg:gap-20`}
        >
          <div className="lg:col-span-4">
            <p className={`${EYEBROW} text-muted-foreground`}>Sebelum mulai</p>
            <h2 className={`mt-4 text-4xl leading-tight font-bold tracking-tight ${INK}`}>
              Masih penasaran?
            </h2>
            <p className={`mt-4 ${MUTED}`}>Ini yang perlu kamu tahu</p>
          </div>

          <div className="divide-border divide-y lg:col-span-8">
            {FAQS.map((faq) => (
              <div key={faq.question} className="flex gap-4 py-5 first:pt-0">
                <ChevronRight className="text-primary mt-1 size-4 shrink-0" />
                <div>
                  <h3 className={`font-bold ${INK}`}>{faq.question}</h3>
                  <p className={`mt-1.5 text-sm leading-relaxed ${MUTED}`}>{faq.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="bg-foreground py-[5.5rem]">
          <div className={`${CONTAINER} text-center`}>
            <h2 className="text-on-dark text-4xl leading-tight font-bold tracking-tight">
              Jarak dekat. Rezeki ikut mendekat.
            </h2>
            <p className="text-on-dark-muted mx-auto mt-4 max-w-xl">
              Temukan jajanan di sekitarmu, atau kenalkan daganganmu kepada tetangga.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="pill" className="bg-lime text-foreground hover:bg-lime/85">
                <Link href="/cari">
                  Cari Pedagang
                  <ArrowUpRight />
                </Link>
              </Button>
              <Button
                asChild
                size="pill"
                className="border-on-dark text-on-dark hover:bg-on-dark/10 border"
              >
                <Link href="/daftar">Saya Pedagang</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-border border-t">
        <div className={`${CONTAINER} py-12`}>
          <div className="flex flex-col justify-between gap-8 sm:flex-row">
            <div>
              <Logo />
              <p className={`mt-2 text-sm ${MUTED}`}>Pedagang keliling, lebih mudah ditemukan.</p>
            </div>
            <nav className="text-muted-foreground flex flex-wrap gap-6 text-sm">
              <a href="#cara-kerja" className="hover:text-foreground">
                Panduan
              </a>
              <a href="#faq" className="hover:text-foreground">
                Kebijakan Privasi
              </a>
              <a href="#faq" className="hover:text-foreground">
                Syarat Penggunaan
              </a>
            </nav>
          </div>
          <p className={`mt-10 text-center text-xs ${MUTED}`}>© 2026 Pekeling</p>
        </div>
      </footer>
    </div>
  );
}
