import { withRoute, parseJson } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { followSellingSessionSchema } from '@/shared/schemas/selling-session';
import { enableAutoFollowForUser } from '@/server/modules/selling-sessions/service';

export const runtime = 'nodejs';

export const POST = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 30, windowMs: 60_000, scope: 'vendor-selling:follow' },
  },
  async ({ req, user, params }) => {
    const sessionId = params.sessionId;
    if (!sessionId) throw new ApiError('BAD_REQUEST', 'ID sesi tidak valid.');
    const body = await parseJson(req, followSellingSessionSchema);
    return enableAutoFollowForUser(user!.id, sessionId, body);
  },
);
