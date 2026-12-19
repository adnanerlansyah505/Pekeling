import { withRoute } from '@/server/http/handler';
import { getUnreadTotal } from '@/server/modules/chat/service';

export const runtime = 'nodejs';

export const GET = withRoute({ auth: 'authenticated' }, async ({ user }) => {
  if (user!.role === 'admin') return { unreadCount: 0 };
  const unreadCount = await getUnreadTotal(user!.id);
  return { unreadCount };
});
