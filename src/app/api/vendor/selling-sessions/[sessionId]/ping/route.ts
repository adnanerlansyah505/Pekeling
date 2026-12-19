import { withRoute, parseJson } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { pingSellingSessionSchema } from '@/shared/schemas/selling-session';
import { recordPingForUser } from '@/server/modules/selling-sessions/service';

export const runtime = 'nodejs';

export const POST = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'vendor-selling:ping' },
  },
  async ({ req, user, params }) => {
    const sessionId = params.sessionId;
    if (!sessionId) throw new ApiError('BAD_REQUEST', 'ID sesi tidak valid.');
    const body = await parseJson(req, pingSellingSessionSchema);
    return recordPingForUser(user!.id, sessionId, body);
  },
);
