import { withRoute, parseJson } from '@/server/http/handler';
import { startSellingSessionSchema } from '@/shared/schemas/selling-session';
import { getCurrentSessionSummary, startSessionForUser } from '@/server/modules/selling-sessions/service';

export const runtime = 'nodejs';

export const GET = withRoute({ auth: 'vendor' }, async ({ user }) => {
  const summary = await getCurrentSessionSummary(user!.id);
  return summary ?? { active: null, todayRevenue: 0, todayRevenueLabel: 'Rp0', todayTransactionCount: 0, todayQuantityTotal: 0 };
});

export const POST = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 20, windowMs: 60_000, scope: 'vendor-selling:start' },
  },
  async ({ req, user }) => {
    const body = await parseJson(req, startSellingSessionSchema);
    return startSessionForUser(user!.id, body);
  },
);
