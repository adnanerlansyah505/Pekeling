import { withRoute, parseJson } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { sendMessage } from '@/server/modules/chat/service';
import { sendChatMessageSchema } from '@/shared/schemas/chat';
import { enforceRateLimit } from '@/server/http/handler';

export const runtime = 'nodejs';

export const POST = withRoute(
  {
    auth: 'authenticated',
    rateLimit: { limit: 60, windowMs: 60_000, scope: 'chat:message-ip' },
  },
  async ({ user, params, req }) => {
    const conversationId = params.conversationId;
    if (!conversationId) throw new ApiError('BAD_REQUEST', 'ID percakapan tidak valid.');

    // Per-user limit (PRD: 20 messages/minute).
    await enforceRateLimit(`chat:message:user:${user!.id}`, 20, 60_000);

    const body = await parseJson(req, sendChatMessageSchema);
    const message = await sendMessage({
      conversationId,
      senderId: user!.id,
      body: body.body,
      type: body.type,
    });
    return { message };
  },
);
