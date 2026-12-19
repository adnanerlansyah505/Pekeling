import { cache } from 'react';
import type { Vendor } from '@/lib/demo-vendors';
import { findLatestSessionByVendor } from '@/server/modules/selling-sessions/repository';
import { toVendor } from './presenter';
import { findVendorBySlug, listMenuItems, listPublishedReviews } from './repository';

/**
 * Public vendor page (`/pedagang/[slug]`). Wrapped in `cache` so
 * `generateMetadata` and the page share one database round-trip per request.
 */
export const getVendorBySlug = cache(async (slug: string): Promise<Vendor | null> => {
  const vendor = await findVendorBySlug(slug);
  if (!vendor) return null;

  const [menus, reviews, session] = await Promise.all([
    listMenuItems([vendor.vendorId]),
    listPublishedReviews(vendor.vendorId, 5),
    findLatestSessionByVendor(vendor.vendorId),
  ]);

  return toVendor({
    vendor,
    menus: menus.get(vendor.vendorId) ?? [],
    session,
    index: 1,
    reviews,
  });
});
