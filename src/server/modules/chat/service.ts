import { ApiError } from '@/server/http/errors';
import { findLatestSessionByVendor, findOpenSessionByVendor } from '@/server/modules/selling-sessions/repository';
import { findVendorBySlug } from '@/server/modules/vendors/repository';
import { paginationMeta } from '@/shared/pagination';
import type {
  ChatConversationDto,
  ChatConversationListItemDto,
  ChatInboxDto,
  ChatMessageDto,
  ChatThreadDto,
  ChatVendorStatus,
} from '@/shared/chat';
import { CHAT_PAGE_SIZE, CHAT_MESSAGE_LIMIT } from '@/shared/chat';
import {
  canCustomerSend,
  messagePreview,
  toConversationDto,
  toMessageDto,
  toMessageDtos,
} from './presenter';
import * as repo from './repository';

const MAX_MESSAGE_LENGTH = 1000;

function assertParticipant(context: repo.ConversationContext, userId: string): 'customer' | 'vendor' {
  if (context.conversation.customerId === userId) return 'customer';
  if (context.vendorUserId === userId) return 'vendor';
  throw new ApiError('FORBIDDEN');
}

async function getVendorStatus(vendorId: string): Promise<ChatVendorStatus> {
  const session = await findLatestSessionByVendor(vendorId);
  return session?.state ?? 'none';
}

function canSendForRole(
  role: 'customer' | 'vendor',
  vendorStatus: ChatVendorStatus,
  conversationStatus: 'open' | 'blocked' | 'archived',
): boolean {
  if (conversationStatus !== 'open') return false;
  if (role === 'vendor') return true;
  return canCustomerSend(vendorStatus);
}

export async function startConversation(
  customerId: string,
  vendorSlug: string,
): Promise<ChatConversationDto> {
  const vendor = await findVendorBySlug(vendorSlug);
  if (!vendor) throw new ApiError('NOT_FOUND', 'Pedagang tidak ditemukan.');

  const existing = await repo.findConversation(customerId, vendor.vendorId);
  const conversation =
    existing ??
    (await (async () => {
      const session = await findOpenSessionByVendor(vendor.vendorId);
      if (!session || (session.state !== 'live' && session.state !== 'last_known')) {
        throw new ApiError(
          'FORBIDDEN',
          'Chat baru hanya bisa dimulai saat pedagang sedang jualan atau terakhir terlihat.',
        );
      }
      return repo.createConversation(customerId, vendor.vendorId);
    })());

  const context = await repo.findConversationContext(conversation.id);
  if (!context) throw new ApiError('NOT_FOUND');
  const vendorStatus = await getVendorStatus(context.conversation.vendorId);
  return toConversationDto({ context, viewerId: customerId, viewerRole: 'customer', vendorStatus });
}

export async function listInbox(
  userId: string,
  input: { page?: number; pageSize?: number },
): Promise<ChatInboxDto> {
  const requestedPage = input.page ?? 1;
  const pageSize = input.pageSize ?? CHAT_PAGE_SIZE;
  const totalItems = await repo.countConversations(userId);
  const pagination = paginationMeta(totalItems, requestedPage, pageSize);
  const rows = await repo.listConversationRowsPage(userId, {
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize,
  });

  const visibleRows = rows.filter((row) => row.lastMessageAt !== null);
  // If empty conversations were excluded from page, total may be slightly off; acceptable for v1.
  const conversationIds = visibleRows.map((row) => row.id);
  const [lastMessages, unreadCounts, statuses] = await Promise.all([
    repo.getLastMessagesByConversationIds(conversationIds),
    repo.getUnreadCounts(userId, conversationIds),
    Promise.all(visibleRows.map((row) => getVendorStatus(row.vendorId))),
  ]);

  const conversations: ChatConversationListItemDto[] = visibleRows.map((row, index) => {
    const last = lastMessages.get(row.id) ?? null;
    const vendorStatus = statuses[index] ?? 'none';
    const viewerRole: 'customer' | 'vendor' = row.customerId === userId ? 'customer' : 'vendor';
    const canSend = canSendForRole(viewerRole, vendorStatus, row.status);

    return {
      id: row.id,
      status: row.status,
      lastMessageAt: row.lastMessageAt?.toISOString() ?? null,
      lastMessagePreview: last ? messagePreview(last.body) : null,
      lastMessageMine: last ? last.senderId === userId : false,
      unreadCount: unreadCounts.get(row.id) ?? 0,
      vendor: { id: row.vendorId, name: row.vendorName, slug: row.vendorSlug },
      customer: { id: row.customerId, name: row.customerName },
      vendorStatus,
      canSend,
    };
  });

  // Keep page metadata stable; count endpoint includes empty conversations but UI hides them.
  return { conversations, pagination };
}

export async function getThread(
  conversationId: string,
  userId: string,
): Promise<ChatThreadDto> {
  const context = await repo.findConversationContext(conversationId);
  if (!context) throw new ApiError('NOT_FOUND', 'Percakapan tidak ditemukan.');
  const viewerRole = assertParticipant(context, userId);
  const vendorStatus = await getVendorStatus(context.conversation.vendorId);
  const rows = await repo.listMessages(conversationId, CHAT_MESSAGE_LIMIT);
  return {
    conversation: toConversationDto({ context, viewerId: userId, viewerRole, vendorStatus }),
    messages: toMessageDtos(rows, userId),
  };
}

export async function getThreadSince(
  conversationId: string,
  userId: string,
  after: Date,
): Promise<{ messages: ChatMessageDto[]; conversation: ChatConversationDto; readReceiptIds: string[] }> {
  const context = await repo.findConversationContext(conversationId);
  if (!context) throw new ApiError('NOT_FOUND', 'Percakapan tidak ditemukan.');
  const viewerRole = assertParticipant(context, userId);
  const vendorStatus = await getVendorStatus(context.conversation.vendorId);
  const [rows, readReceiptIds] = await Promise.all([
    repo.listMessagesAfter(conversationId, after),
    repo.listReadReceiptIds(conversationId, userId),
  ]);
  return {
    conversation: toConversationDto({ context, viewerId: userId, viewerRole, vendorStatus }),
    messages: toMessageDtos(rows, userId),
    readReceiptIds,
  };
}

export async function sendMessage(input: {
  conversationId: string;
  senderId: string;
  body: string;
  type?: 'text' | 'template' | 'location' | 'system';
}): Promise<ChatMessageDto> {
  const body = input.body.trim();
  if (!body) throw new ApiError('VALIDATION_ERROR', 'Pesan tidak boleh kosong.');
  if (body.length > MAX_MESSAGE_LENGTH) {
    throw new ApiError('VALIDATION_ERROR', `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
  }

  const context = await repo.findConversationContext(input.conversationId);
  if (!context) throw new ApiError('NOT_FOUND', 'Percakapan tidak ditemukan.');
  const senderRole = assertParticipant(context, input.senderId);

  if (context.conversation.status !== 'open') {
    throw new ApiError('FORBIDDEN', 'Percakapan ini sudah ditutup.');
  }

  const vendorStatus = await getVendorStatus(context.conversation.vendorId);
  if (senderRole === 'customer' && !canCustomerSend(vendorStatus)) {
    throw new ApiError('FORBIDDEN', 'Pedagang sudah tutup. Kamu belum bisa mengirim pesan sekarang.');
  }

  const row = await repo.insertMessage({
    conversationId: input.conversationId,
    senderId: input.senderId,
    body,
    type: input.type ?? 'text',
  });

  return toMessageDto(row, input.senderId);
}

export async function markRead(conversationId: string, userId: string): Promise<{ updated: number }> {
  const context = await repo.findConversationContext(conversationId);
  if (!context) throw new ApiError('NOT_FOUND', 'Percakapan tidak ditemukan.');
  assertParticipant(context, userId);
  const updated = await repo.markMessagesRead(conversationId, userId);
  return { updated };
}

export async function getUnreadTotal(userId: string): Promise<number> {
  return repo.countUnreadTotal(userId);
}

export async function getConversationForUser(
  conversationId: string,
  userId: string,
): Promise<ChatConversationDto> {
  const context = await repo.findConversationContext(conversationId);
  if (!context) throw new ApiError('NOT_FOUND', 'Percakapan tidak ditemukan.');
  const viewerRole = assertParticipant(context, userId);
  const vendorStatus = await getVendorStatus(context.conversation.vendorId);
  return toConversationDto({ context, viewerId: userId, viewerRole, vendorStatus });
}
