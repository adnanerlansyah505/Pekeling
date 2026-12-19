import type { MessageRow } from '@/server/db/schema';
import type { ChatConversationDto, ChatMessageDto, ChatVendorStatus } from '@/shared/chat';
import type { ConversationContext } from './repository';

export function toMessageDto(row: MessageRow, viewerId: string): ChatMessageDto {
  return {
    id: row.id,
    body: row.body,
    type: row.type,
    mine: row.senderId === viewerId,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  };
}

export function toMessageDtos(rows: MessageRow[], viewerId: string): ChatMessageDto[] {
  return rows.map((row) => toMessageDto(row, viewerId));
}

export function messagePreview(body: string, maxLength = 80): string {
  const normalized = body.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1)}…`;
}

export function vendorStatusLabel(status: ChatVendorStatus): string {
  switch (status) {
    case 'live':
      return 'Sedang jualan';
    case 'last_known':
      return 'Terakhir terlihat';
    case 'inactive':
    case 'closed':
    case 'none':
      return 'Sedang tutup';
  }
}

export function canCustomerSend(vendorStatus: ChatVendorStatus): boolean {
  return vendorStatus === 'live' || vendorStatus === 'last_known';
}

export function canVendorSend(): boolean {
  return true;
}

export function sendDisabledReason(
  viewerRole: 'customer' | 'vendor',
  vendorStatus: ChatVendorStatus,
  conversationStatus: 'open' | 'blocked' | 'archived',
): string | null {
  if (conversationStatus === 'blocked') {
    return 'Percakapan ini diblokir. Kamu belum bisa mengirim pesan.';
  }
  if (conversationStatus === 'archived') {
    return 'Percakapan ini diarsipkan.';
  }
  if (viewerRole === 'customer' && !canCustomerSend(vendorStatus)) {
    return 'Pedagang sudah tutup. Kamu masih bisa membaca percakapan ini, tetapi belum bisa mengirim pesan.';
  }
  return null;
}

export function toConversationDto(input: {
  context: ConversationContext;
  viewerId: string;
  viewerRole: 'customer' | 'vendor';
  vendorStatus: ChatVendorStatus;
}): ChatConversationDto {
  const { context, viewerRole, vendorStatus } = input;
  const reason = sendDisabledReason(viewerRole, vendorStatus, context.conversation.status);
  const canSend =
    context.conversation.status === 'open' &&
    (viewerRole === 'vendor' ? canVendorSend() : canCustomerSend(vendorStatus));

  return {
    id: context.conversation.id,
    status: context.conversation.status,
    createdAt: context.conversation.createdAt.toISOString(),
    lastMessageAt: context.conversation.lastMessageAt?.toISOString() ?? null,
    vendor: {
      id: context.conversation.vendorId,
      name: context.vendorName,
      slug: context.vendorSlug,
    },
    customer: {
      id: context.conversation.customerId,
      name: context.customerName,
    },
    viewerRole,
    vendorStatus,
    canSend,
    sendDisabledReason: reason,
  };
}
