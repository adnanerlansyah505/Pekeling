import { withRoute, parseJson, parseQuery } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { startConversation, listInbox } from '@/server/modules/chat/service';
import { chatInboxQuerySchema, startChatSchema } from '@/shared/schemas/chat';
import { CHAT_PAGE_SIZE } from '@/shared/chat';

export const runtime = 'nodejs';

export const GET = withRoute({ auth: 'authenticated' }, async ({ req, user }) => {
  if (user!.role === 'admin') {
    return { conversations: [], pagination: { page: 1, pageSize: CHAT_PAGE_SIZE, totalItems: 0, totalPages: 0, hasPreviousPage: false, hasNextPage: false } };
  }
  const query = parseQuery(req, chatInboxQuerySchema);
  const page = Number.parseInt(query.page ?? '', 10);
  const rawPageSize = Number.parseInt(query.pageSize ?? '', 10);
  return listInbox(user!.id, {
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(rawPageSize) && rawPageSize > 0 ? rawPageSize : CHAT_PAGE_SIZE,
  });
});

export const POST = withRoute(
  {
    auth: 'authenticated',
    rateLimit: { limit: 30, windowMs: 60_000, scope: 'chat:start' },
  },
  async ({ req, user }) => {
    if (user!.role !== 'customer') {
      throw new ApiError('FORBIDDEN', 'Hanya pembeli yang bisa memulai chat baru.');
    }
    const body = await parseJson(req, startChatSchema);
    const conversation = await startConversation(user!.id, body.vendorSlug);
    return { conversation };
  },
);
