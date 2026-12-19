import { withRoute } from '@/server/http/handler';
import { nearbyVendors } from '@/server/modules/geo/service';
import { DEFAULT_RADIUS_METERS, PILOT_CENTER } from '@/platform/map';

export const runtime = 'nodejs';

/**
 * Live nearby-vendor feed. The response shape (`{ vendors, polledAt }`) is the
 * same one the demo feed returned, so the map component did not change when
 * the source moved to PostGIS.
 */
export const GET = withRoute({ auth: 'public' }, async ({ req }) => {
  const latitude = Number(req.nextUrl.searchParams.get('lat')) || PILOT_CENTER.latitude;
  const longitude = Number(req.nextUrl.searchParams.get('lng')) || PILOT_CENTER.longitude;
  const radiusMeters =
    Number(req.nextUrl.searchParams.get('radius')) || DEFAULT_RADIUS_METERS;

  return nearbyVendors({ latitude, longitude, radiusMeters });
});
