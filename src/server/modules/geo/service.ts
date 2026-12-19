import type { Vendor } from '@/lib/demo-vendors';
import { nearby as nearbyRows } from '@/server/modules/selling-sessions/repository';
import { clampRadius, MAX_NEARBY_RESULTS } from '@/server/modules/vendors/domain';
import { toVendor } from '@/server/modules/vendors/presenter';
import { listMenuItems } from '@/server/modules/vendors/repository';

export interface NearbyVendorsInput {
  latitude: number;
  longitude: number;
  radiusMeters?: number;
}

export interface NearbyVendorsResult {
  vendors: Vendor[];
  polledAt: string;
}

/**
 * Spatial use case behind `GET /api/geo/nearby` and the search screen.
 *
 * The response shape is unchanged from the demo feed: `{ vendors, polledAt }`.
 * Buyer coordinates are only used for this request and are never stored.
 */
export async function nearbyVendors(input: NearbyVendorsInput): Promise<NearbyVendorsResult> {
  const radiusMeters = clampRadius(input.radiusMeters);

  const rows = await nearbyRows({
    latitude: input.latitude,
    longitude: input.longitude,
    radiusMeters,
  });

  const visible = rows.slice(0, MAX_NEARBY_RESULTS);
  const menus = await listMenuItems(visible.map((row) => row.vendorId));

  const vendors = visible.map((row, index) =>
    toVendor({
      vendor: row,
      menus: menus.get(row.vendorId) ?? [],
      session: row,
      index: index + 1,
    }),
  );

  return { vendors, polledAt: new Date().toISOString() };
}
