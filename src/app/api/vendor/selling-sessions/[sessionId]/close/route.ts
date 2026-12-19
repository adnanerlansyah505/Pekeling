import { withRoute } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { closeSessionForUser } from '@/server/modules/selling-sessions/service';

export const runtime = 'nodejs';

export const POST = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 20, windowMs: 60_000, scope: 'vendor-selling:close' },
  },
  async ({ user, params }) => {
    const sessionId = params.sessionId;
    if (!sessionId) throw new ApiError('BAD_REQUEST', 'ID sesi tidak valid.');
    return closeSessionForUser(user!.id, sessionId);
  },
);
