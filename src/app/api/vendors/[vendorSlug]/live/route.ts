import { withRoute } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { getVendorBySlug } from '@/server/modules/vendors/service';

export const runtime = 'nodejs';

/** Lightweight live snapshot for the public vendor detail page. */
export const GET = withRoute(
  {
    auth: 'public',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'vendors:live' },
  },
  async ({ params }) => {
    const vendor = await getVendorBySlug(params.vendorSlug);
    if (!vendor) throw new ApiError('NOT_FOUND', 'Pedagang tidak ditemukan.');
    return { vendor };
  },
);
