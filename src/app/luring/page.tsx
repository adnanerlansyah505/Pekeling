import type { Metadata } from 'next';
import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/brand/logo';

export const metadata: Metadata = {
  title: 'Tidak ada koneksi',
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 px-4 text-center">
      <Logo />

      <div className="bg-muted flex size-16 items-center justify-center rounded-full">
        <WifiOff className="text-muted-foreground size-7" />
      </div>

      <div className="max-w-sm space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Anda sedang offline</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Peta dan posisi pedagang membutuhkan koneksi internet. Sambungkan kembali perangkat Anda,
          lalu coba muat ulang halaman ini.
        </p>
      </div>

      <Button asChild>
        <Link href="/">Coba lagi</Link>
      </Button>
    </main>
  );
}
