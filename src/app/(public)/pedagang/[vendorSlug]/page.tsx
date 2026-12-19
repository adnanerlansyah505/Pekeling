import { notFound } from 'next/navigation';
import { VendorDetailClient } from './vendor-detail-client';
import { getPublicSessionUser } from '@/server/auth/session';
import { getVendorBySlug } from '@/server/modules/vendors/service';
import { isFavoriteBySlug } from '@/server/modules/favorites/service';
import type { Metadata } from 'next';

interface VendorPageProps {
  params: Promise<{ vendorSlug: string }>;
}

export async function generateMetadata({ params }: VendorPageProps): Promise<Metadata> {
  const { vendorSlug } = await params;
  const vendor = await getVendorBySlug(vendorSlug);

  if (!vendor) {
    return {
      title: 'Pedagang tidak ditemukan',
    };
  }

  const ratingText =
    vendor.reviewCount >= 3
      ? `Rating ${vendor.rating.toFixed(1)} (${vendor.reviewCount} ulasan). `
      : '';

  const closeText =
    vendor.closesAt && vendor.closesAt !== '—' ? `Perkiraan tutup ${vendor.closesAt}.` : '';

  return {
    title: `${vendor.name} · Pekeling`,
    description: `${vendor.categoryLabel} di ${vendor.spot}. ${ratingText}${closeText}`.trim(),
    openGraph: {
      title: `${vendor.name} · Pekeling`,
      description: `${vendor.categoryLabel} · ${vendor.spot}. ${closeText}`.trim(),
      type: 'website',
      locale: 'id_ID',
    },
  };
}

export default async function VendorPage({ params }: VendorPageProps) {
  const { vendorSlug } = await params;
  const [vendor, user] = await Promise.all([getVendorBySlug(vendorSlug), getPublicSessionUser()]);

  if (!vendor) {
    notFound();
  }

  const isFavorite =
    user?.role === 'customer' ? await isFavoriteBySlug(user.id, vendorSlug) : false;

  return (
    <VendorDetailClient
      vendor={vendor}
      user={user}
      isFavorite={isFavorite}
      logoutRedirect={`/pedagang/${vendorSlug}`}
    />
  );
}
