import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Store } from 'lucide-react';
import { MenuManager } from '@/components/menus/menu-manager';
import { AppHeader } from '@/components/navigation/app-header';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { requireUser } from '@/server/auth/session';
import { getVendorMenuContextOrNull } from '@/server/modules/menus/service';
import { homePathForRole } from '@/shared/routes';

export const metadata: Metadata = {
  title: 'Kelola menu',
  description: 'Tambah, ubah, hapus, dan atur ketersediaan menu jualanmu.',
};

const TABS = [
  { href: '/beranda/usaha', label: 'Profil', active: false },
  { href: '/beranda/usaha/menu', label: 'Menu', active: true },
];

export default async function VendorMenuPage() {
  const user = await requireUser('/beranda/usaha/menu');
  if (user.role !== 'vendor') redirect(homePathForRole(user.role));

  const context = await getVendorMenuContextOrNull(user.id);

  return (
    <div className="bg-background min-h-svh">
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-10">
        <Link
          href="/beranda/usaha"
          className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm font-medium"
        >
          <ArrowLeft className="size-4" />
          Kembali ke usaha
        </Link>

        <div className="mb-6">
          <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">
            Usaha saya
          </p>
          <h1 className="text-foreground mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Kelola menu
          </h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            Atur menu yang tampil di profil usahamu. Tandai menu habis jika stok hari ini kosong.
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
              Menu hanya bisa dikelola setelah profil usaha dibuat.
            </p>
            <Button asChild size="pill" className="mt-5">
              <Link href="/daftar/pedagang/usaha">Lengkapi profil usaha</Link>
            </Button>
          </Card>
        ) : (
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
                    ? 'Menu yang kamu simpan akan tampil ke pelanggan setelah profil usahamu disetujui.'
                    : 'Perubahan menu disimpan, tetapi tidak akan tampil ke pelanggan selama profil ditangguhkan.'}
                </AlertDescription>
              </Alert>
            )}

            <MenuManager initialItems={context.items} vendorName={context.vendor.name} />
          </div>
        )}
      </main>

      <MobileBottomNav role="vendor" />
    </div>
  );
}
