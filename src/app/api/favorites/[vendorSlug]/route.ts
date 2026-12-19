import { withRoute } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { removeFavoriteBySlug } from '@/server/modules/favorites/service';

export const runtime = 'nodejs';

export const DELETE = withRoute(
  {
    auth: 'customer',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'favorites:remove' },
  },
  async ({ params, user }) => {
    const vendorSlug = params.vendorSlug?.trim();
    if (!vendorSlug) {
      throw new ApiError('BAD_REQUEST', 'Slug pedagang wajib diisi.');
    }

    await removeFavoriteBySlug(user!.id, vendorSlug);
    return { vendorSlug, favorite: false };
  },
);
