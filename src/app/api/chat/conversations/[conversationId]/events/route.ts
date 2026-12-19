import type { NextRequest } from 'next/server';
import { getAuthUser } from '@/server/http/auth';
import { ApiError } from '@/server/http/errors';
import { jsonError } from '@/server/http/response';
import { getConversationForUser, getThread, getThreadSince } from '@/server/modules/chat/service';
import * as repo from '@/server/modules/chat/repository';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function encodeEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function GET(
  req: NextRequest,
  segment: { params: Promise<{ conversationId: string }> },
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return jsonError(new ApiError('UNAUTHORIZED'));
    if (user.role === 'admin') return jsonError(new ApiError('FORBIDDEN'));

    const { conversationId } = await segment.params;
    if (!conversationId) return jsonError(new ApiError('BAD_REQUEST', 'ID percakapan tidak valid.'));

    // Validate access up front.
    await getConversationForUser(conversationId, user.id);

    const encoder = new TextEncoder();
    let closed = false;
    let lastSeenIso: string | null = null;
    let lastCanSend: boolean | null = null;
    let lastVendorStatus: string | null = null;
    let lastReadReceiptKey = '';

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: string, data: unknown) => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(encodeEvent(event, data)));
          } catch {
            // stream closed
          }
        };

        const close = () => {
          if (closed) return;
          closed = true;
          clearInterval(timer);
          clearTimeout(maxTimer);
          try {
            controller.close();
          } catch {
            // already closed
          }
        };

        req.signal.addEventListener('abort', close, { once: true });

        const tick = async (initial: boolean) => {
          if (closed) return;
          try {
            if (initial || !lastSeenIso) {
              const snapshot = await getThread(conversationId, user.id);
              const readReceiptIds = await repo.listReadReceiptIds(conversationId, user.id);
              lastSeenIso = snapshot.messages.at(-1)?.createdAt ?? new Date().toISOString();
              lastReadReceiptKey = readReceiptIds.join(',');
              lastCanSend = snapshot.conversation.canSend;
              lastVendorStatus = snapshot.conversation.vendorStatus;
              send('snapshot', {
                conversation: snapshot.conversation,
                messages: snapshot.messages,
                readReceiptIds,
                serverTime: new Date().toISOString(),
              });
              return;
            }

            const payload = await getThreadSince(conversationId, user.id, new Date(lastSeenIso));
            const latest = payload.messages.at(-1);
            if (latest) lastSeenIso = latest.createdAt;

            const readReceiptKey = payload.readReceiptIds.join(',');
            const statusChanged =
              lastCanSend !== payload.conversation.canSend ||
              lastVendorStatus !== payload.conversation.vendorStatus;

            if (payload.messages.length > 0) {
              send('message.created', {
                messages: payload.messages,
                serverTime: new Date().toISOString(),
              });
            }
            if (readReceiptKey !== lastReadReceiptKey) {
              send('read.updated', {
                readReceiptIds: payload.readReceiptIds,
                serverTime: new Date().toISOString(),
              });
            }
            if (statusChanged) {
              send('conversation.updated', {
                conversation: payload.conversation,
                serverTime: new Date().toISOString(),
              });
            }

            lastReadReceiptKey = readReceiptKey;
            lastCanSend = payload.conversation.canSend;
            lastVendorStatus = payload.conversation.vendorStatus;
          } catch (error) {
            if (closed) return;
            const message = error instanceof ApiError ? error.message : 'Koneksi chat terganggu.';
            send('error', { message });
          }
        };

        await tick(true);
        send('heartbeat', { serverTime: new Date().toISOString() });

        const timer = setInterval(() => {
          void tick(false);
        }, 2000);

        const maxTimer = setTimeout(() => {
          if (closed) return;
          send('heartbeat', { serverTime: new Date().toISOString(), reconnect: true });
          close();
        }, 45_000);
      },
      cancel() {
        closed = true;
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    if (error instanceof ApiError) return jsonError(error);
    console.error('[chat events] unhandled error:', error);
    return jsonError(new ApiError('INTERNAL_ERROR'));
  }
}
