import { withRoute } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { getThread } from '@/server/modules/chat/service';

export const runtime = 'nodejs';

export const GET = withRoute({ auth: 'authenticated' }, async ({ user, params }) => {
  const conversationId = params.conversationId;
  if (!conversationId) throw new ApiError('BAD_REQUEST', 'ID percakapan tidak valid.');
  return getThread(conversationId, user!.id);
});
