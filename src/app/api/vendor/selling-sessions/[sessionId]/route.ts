import { withRoute, parseJson } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { moveSellingSessionSchema } from '@/shared/schemas/selling-session';
import { moveSessionForUser } from '@/server/modules/selling-sessions/service';

export const runtime = 'nodejs';

export const PATCH = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 30, windowMs: 60_000, scope: 'vendor-selling:move' },
  },
  async ({ req, user, params }) => {
    const sessionId = params.sessionId;
    if (!sessionId) throw new ApiError('BAD_REQUEST', 'ID sesi tidak valid.');
    const body = await parseJson(req, moveSellingSessionSchema);
    return moveSessionForUser(user!.id, sessionId, body);
  },
);
