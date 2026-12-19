import type { Metadata } from 'next';
import { VendorSearch } from '@/components/search/vendor-search';
import { getPublicSessionUser } from '@/server/auth/session';
import { listFavoriteSlugs } from '@/server/modules/favorites/service';

export const metadata: Metadata = {
  title: 'Cari Pedagang',
  description:
    'Temukan pedagang jajanan yang sedang berjualan di sekitarmu. Lihat lokasi, menu, jarak, dan status pembaruan.',
};

export default async function CariPedagangPage() {
  const user = await getPublicSessionUser();
  const favoriteSlugs =
    user?.role === 'customer' ? await listFavoriteSlugs(user.id) : [];

  return <VendorSearch user={user} initialFavoriteSlugs={favoriteSlugs} />;
}
