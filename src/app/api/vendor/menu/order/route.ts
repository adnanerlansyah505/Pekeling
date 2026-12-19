import { withRoute, parseJson } from '@/server/http/handler';
import { reorderMenuItemsSchema } from '@/shared/schemas/menu';
import { reorderMyMenuItems } from '@/server/modules/menus/service';

export const runtime = 'nodejs';

export const PUT = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'vendor-menu:reorder' },
  },
  async ({ req, user }) => {
    const body = await parseJson(req, reorderMenuItemsSchema);
    const items = await reorderMyMenuItems(user!.id, body.itemIds);
    return { items };
  },
);
