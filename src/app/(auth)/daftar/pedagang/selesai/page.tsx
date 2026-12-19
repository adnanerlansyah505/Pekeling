import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Clock3 } from 'lucide-react';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Pengajuan dikirim',
};

export default function VendorSubmittedPage() {
  return (
    <AuthSplitShell>
      <div className="space-y-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="bg-success/15 text-success flex size-14 items-center justify-center rounded-full">
            <CheckCircle2 className="size-7" aria-hidden />
          </span>
          <div className="space-y-3">
            <h1 className="text-2xl font-bold tracking-tight">Tinggal tunggu sebentar, Pak Asep.</h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Pengajuan usaha Siomay Pak Asep sudah kami terima. Kami akan meninjaunya dan
              memberi kabar begitu ada keputusan.
            </p>
          </div>
          <Badge variant="stale" className="gap-1.5">
            <Clock3 className="size-3.5" aria-hidden />
            MENUNGGU PERSETUJUAN
          </Badge>
        </div>

        <div className="border-border bg-muted/50 space-y-3 rounded-xl border p-4 text-sm">
          <p className="font-semibold">Apa selanjutnya?</p>
          <p className="text-muted-foreground leading-relaxed">
            Kamu bisa melihat status pengajuan kapan saja. Begitu disetujui, akun pedagang aktif dan
            kamu bisa mulai jualan dari browser.
          </p>
        </div>

        <div className="space-y-3">
          <Button asChild size="pill" className="w-full">
            <Link href="/beranda">Lihat pengajuan saya</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/">Jelajahi pedagang sekitar</Link>
          </Button>
        </div>
      </div>
    </AuthSplitShell>
  );
}
