import { withRoute } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { markRead } from '@/server/modules/chat/service';

export const runtime = 'nodejs';

export const POST = withRoute({ auth: 'authenticated' }, async ({ user, params }) => {
  const conversationId = params.conversationId;
  if (!conversationId) throw new ApiError('BAD_REQUEST', 'ID percakapan tidak valid.');
  return markRead(conversationId, user!.id);
});
