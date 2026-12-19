import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-6 text-center">
      <h1 className="mb-4 text-6xl font-bold text-primary">404</h1>
      <h2 className="mb-4 text-xl font-semibold text-foreground">Halaman tidak ditemukan</h2>
      <p className="mb-8 text-muted-foreground max-w-sm">
        Maaf, halaman yang Anda cari tidak ada atau sudah dipindahkan.
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/cari">
            <Search className="mr-2 size-4" />
            Cari pedagang
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="mr-2 size-4" />
            Kembali ke beranda
          </Link>
        </Button>
      </div>
    </div>
  );
}