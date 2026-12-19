import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Heart, Search } from 'lucide-react';
import { FavoriteVendorCard } from '@/components/favorites/favorite-vendor-card';
import { AppHeader } from '@/components/navigation/app-header';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { requireUser } from '@/server/auth/session';
import { listFavoriteVendors } from '@/server/modules/favorites/service';
import { FAVORITES_PAGE_SIZE } from '@/shared/favorites';
import { buildPageHref, parsePageParam } from '@/shared/pagination';
import { homePathForRole } from '@/shared/routes';

export const metadata: Metadata = {
  title: 'Favorit',
  description: 'Daftar pedagang favoritmu, lengkap dengan status sedang berjualan atau tidak.',
};

interface FavoritePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function FavoritePage({ searchParams }: FavoritePageProps) {
  const user = await requireUser('/favorit');
  if (user.role !== 'customer') redirect(homePathForRole(user.role));

  const params = await searchParams;
  const requestedPage = parsePageParam(params.page);
  const result = await listFavoriteVendors(user.id, {
    page: requestedPage,
    pageSize: FAVORITES_PAGE_SIZE,
  });

  // Canonicalise out-of-range deep links so the URL always matches the cards.
  if (result.pagination.totalItems === 0 && requestedPage > 1) {
    redirect(buildPageHref('/favorit', params, 1));
  }
  if (result.pagination.page !== requestedPage) {
    redirect(buildPageHref('/favorit', params, result.pagination.page));
  }

  const favorites = result.favorites;
  const onlineOnPage = favorites.filter((vendor) => vendor.online).length;

  return (
    <div className="bg-background min-h-svh">
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-10">
        <section className="bg-lime/40 rounded-3xl p-5 sm:p-6 lg:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">
                Favorit
              </p>
              <h1 className="text-foreground mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Pedagang favoritmu
              </h1>
              <p className="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed">
                Simpan pedagang yang ingin kamu temui lagi. Status online dan offline dihitung
                dari pembaruan sesi jualan terakhir.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="bg-background/80">
                <Heart className="size-3.5 fill-current" />
                {result.pagination.totalItems} favorit
              </Badge>
              <Badge variant="success" className="gap-1.5">
                <span className="bg-success size-1.5 rounded-full" />
                {onlineOnPage} online di halaman ini
              </Badge>
            </div>
          </div>

          <Button asChild size="pill" className="mt-5 w-full sm:w-auto">
            <Link href="/cari">
              <Search aria-hidden />
              Cari pedagang lain
            </Link>
          </Button>
        </section>

        <section id="daftar-favorit" className="mt-6 sm:mt-8">
          {favorites.length > 0 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {favorites.map((vendor) => (
                  <FavoriteVendorCard key={vendor.slug} vendor={vendor} />
                ))}
              </div>

              <Pagination
                pagination={result.pagination}
                basePath="/favorit"
                searchParams={params}
                itemLabel="favorit"
                className="mt-6 sm:mt-8"
              />
            </>
          ) : (
            <Card className="border-dashed p-8 text-center sm:p-12">
              <span className="bg-primary/12 text-primary mx-auto flex size-14 items-center justify-center rounded-2xl">
                <Heart className="size-6" />
              </span>
              <h2 className="text-foreground mt-4 text-lg font-bold">Belum ada pedagang favorit</h2>
              <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-relaxed">
                Tekan ikon hati pada pedagang di halaman jelajah atau detail pedagang untuk
                menyimpannya di sini.
              </p>
              <Button asChild size="pill" className="mt-5">
                <Link href="/cari">
                  Jelajah pedagang
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            </Card>
          )}
        </section>
      </main>

      <MobileBottomNav role="customer" />
    </div>
  );
}
