import { withRoute, parseJson } from '@/server/http/handler';
import { createMenuItemSchema } from '@/shared/schemas/menu';
import { createMyMenuItem, listMyMenuItems } from '@/server/modules/menus/service';

export const runtime = 'nodejs';

export const GET = withRoute({ auth: 'vendor' }, async ({ user }) => {
  const items = await listMyMenuItems(user!.id);
  return { items, fetchedAt: new Date().toISOString() };
});

export const POST = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'vendor-menu:create' },
  },
  async ({ req, user }) => {
    const body = await parseJson(req, createMenuItemSchema);
    const item = await createMyMenuItem(user!.id, body);
    return { item };
  },
);
