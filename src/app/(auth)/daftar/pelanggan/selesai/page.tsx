import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Akun siap',
};

export default function CustomerDonePage() {
  return (
    <AuthSplitShell
      eyebrow="MASUK KE PEKELING"
      title="Jajanan dekat, gampang ditemukan."
      description="Cari pedagang jajanan di sekitarmu dan pantau lokasi terakhir mereka langsung dari browser."
      features={[
        { number: '01', text: 'Gratis untuk pelanggan' },
        { number: '02', text: 'Langsung lewat browser' },
        { number: '03', text: 'Lihat usia lokasi pedagang' },
      ]}
      noteTitle="Satu hal penting"
      note="Lokasi pedagang diperbarui saat mode jualan terbuka. Kami menampilkan usia lokasi, bukan janji pelacakan tanpa henti."
    >
      <div className="space-y-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="bg-success/15 text-success flex size-14 items-center justify-center rounded-full">
            <CheckCircle2 className="size-7" aria-hidden />
          </span>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Akun kamu sudah siap.</h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Nomor HP kamu terverifikasi. Sekarang kamu bisa mencari pedagang jajanan di sekitar
              Cikarang Utara.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <Button asChild size="pill" className="w-full">
            <Link href="/beranda">Buka beranda</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/cari">Cari pedagang</Link>
          </Button>
        </div>
      </div>
    </AuthSplitShell>
  );
}
