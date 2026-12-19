import { withRoute, parseJson } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { updateMenuItemSchema } from '@/shared/schemas/menu';
import { deleteMyMenuItem, updateMyMenuItem } from '@/server/modules/menus/service';

export const runtime = 'nodejs';

function itemIdFromParams(params: Record<string, string>): string {
  const itemId = params.itemId?.trim();
  if (!itemId) throw new ApiError('BAD_REQUEST', 'ID menu wajib diisi.');
  return itemId;
}

export const PATCH = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 120, windowMs: 60_000, scope: 'vendor-menu:update' },
  },
  async ({ req, user, params }) => {
    const body = await parseJson(req, updateMenuItemSchema);
    const item = await updateMyMenuItem(user!.id, itemIdFromParams(params), body);
    return { item };
  },
);

export const DELETE = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'vendor-menu:delete' },
  },
  async ({ user, params }) => {
    await deleteMyMenuItem(user!.id, itemIdFromParams(params));
    return { deleted: true };
  },
);
