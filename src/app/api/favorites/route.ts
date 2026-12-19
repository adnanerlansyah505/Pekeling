import { z } from 'zod';
import { withRoute, parseJson } from '@/server/http/handler';
import { addFavoriteBySlug, listFavoriteVendors } from '@/server/modules/favorites/service';
import { FAVORITES_PAGE_SIZE } from '@/shared/favorites';
import { parsePageParam } from '@/shared/pagination';
import { favoriteVendorBodySchema } from '@/shared/schemas/favorites';

export const runtime = 'nodejs';

const querySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export const GET = withRoute({ auth: 'customer' }, async ({ req, user }) => {
  const query = querySchema.parse({
    page: req.nextUrl.searchParams.get('page') ?? undefined,
    pageSize: req.nextUrl.searchParams.get('pageSize') ?? undefined,
  });
  const page = parsePageParam(query.page);
  const rawPageSize = Number.parseInt(query.pageSize ?? '', 10);
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize > 0 ? rawPageSize : FAVORITES_PAGE_SIZE;

  const result = await listFavoriteVendors(user!.id, { page, pageSize });

  return {
    favorites: result.favorites,
    pagination: result.pagination,
    fetchedAt: new Date().toISOString(),
  };
});

export const POST = withRoute(
  {
    auth: 'customer',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'favorites:add' },
  },
  async ({ req, user }) => {
    const body = await parseJson(req, favoriteVendorBodySchema);
    await addFavoriteBySlug(user!.id, body.vendorSlug);
    return { vendorSlug: body.vendorSlug, favorite: true };
  },
);
