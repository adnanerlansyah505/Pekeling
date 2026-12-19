import type { PaginationMeta } from './pagination';
import type { SessionState } from '@/server/modules/selling-sessions/domain';

export type ChatVendorStatus = SessionState | 'none';

export interface ChatMessageDto {
  id: string;
  body: string;
  type: 'text' | 'template' | 'location' | 'system';
  mine: boolean;
  createdAt: string;
  readAt: string | null;
}

export interface ChatParticipantDto {
  id: string;
  name: string;
  role: 'customer' | 'vendor';
  avatarUrl: string | null;
  vendorSlug?: string;
}

export interface ChatConversationListItemDto {
  id: string;
  status: 'open' | 'blocked' | 'archived';
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  lastMessageMine: boolean;
  unreadCount: number;
  vendor: {
    id: string;
    name: string;
    slug: string;
  };
  customer: {
    id: string;
    name: string;
  };
  vendorStatus: ChatVendorStatus;
  canSend: boolean;
}

export interface ChatConversationDto {
  id: string;
  status: 'open' | 'blocked' | 'archived';
  createdAt: string;
  lastMessageAt: string | null;
  vendor: {
    id: string;
    name: string;
    slug: string;
  };
  customer: {
    id: string;
    name: string;
  };
  viewerRole: 'customer' | 'vendor';
  vendorStatus: ChatVendorStatus;
  canSend: boolean;
  sendDisabledReason: string | null;
}

export interface ChatInboxDto {
  conversations: ChatConversationListItemDto[];
  pagination: PaginationMeta;
}

export interface ChatThreadDto {
  conversation: ChatConversationDto;
  messages: ChatMessageDto[];
}

export const CHAT_PAGE_SIZE = 20;
export const CHAT_MESSAGE_LIMIT = 100;

export const CHAT_TEMPLATES = [
  'Masih ada?',
  'Saya tunggu di mana?',
  'Pesan 5 porsi',
] as const;
