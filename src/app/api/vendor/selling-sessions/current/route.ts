import { withRoute } from '@/server/http/handler';
import { getCurrentSessionSummary } from '@/server/modules/selling-sessions/service';

export const runtime = 'nodejs';

export const GET = withRoute({ auth: 'vendor' }, async ({ user }) => {
  const summary = await getCurrentSessionSummary(user!.id);
  return summary ?? {
    active: null,
    todayRevenue: 0,
    todayRevenueLabel: 'Rp0',
    todayTransactionCount: 0,
    todayQuantityTotal: 0,
  };
});
