import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { cn } from '@/lib/utils';
import type { PaginationMeta } from '@/shared/pagination';
import type { ChatConversationListItemDto } from '@/shared/chat';

interface ChatInboxProps {
  conversations: ChatConversationListItemDto[];
  pagination: PaginationMeta;
  basePath: string;
  searchParams: Record<string, string | string[] | undefined>;
  viewerRole: 'customer' | 'vendor';
}

function statusBadge(status: ChatConversationListItemDto['vendorStatus']) {
  switch (status) {
    case 'live':
      return { label: 'Jualan', variant: 'success' as const };
    case 'last_known':
      return { label: 'Terakhir terlihat', variant: 'secondary' as const };
    default:
      return { label: 'Tutup', variant: 'outline' as const };
  }
}

function formatTime(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  const sameDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date) ===
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  if (sameDay) {
    return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).format(date);
  }
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }).format(date);
}

export function ChatInbox({ conversations, pagination, basePath, searchParams, viewerRole }: ChatInboxProps) {
  if (conversations.length === 0) {
    return (
      <Card className="border-dashed p-8 text-center sm:p-12">
        <span className="bg-primary/12 text-primary mx-auto flex size-14 items-center justify-center rounded-2xl">
          <MessageCircle className="size-6" />
        </span>
        <h2 className="text-foreground mt-4 text-lg font-bold">Belum ada percakapan</h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-relaxed">
          {viewerRole === 'customer'
            ? 'Mulai chat dari halaman pedagang saat pedagang sedang jualan atau terakhir terlihat.'
            : 'Percakapan akan muncul saat pembeli menghubungi usahamu.'}
        </p>
        {viewerRole === 'customer' && (
          <Link href="/cari" className="text-primary hover:text-primary/80 mt-4 inline-flex text-sm font-semibold">
            Cari pedagang
          </Link>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="divide-border divide-y">
          {conversations.map((conversation) => {
            const otherName = viewerRole === 'customer' ? conversation.vendor.name : conversation.customer.name;
            const preview = conversation.lastMessagePreview
              ? `${conversation.lastMessageMine ? 'Kamu: ' : ''}${conversation.lastMessagePreview}`
              : 'Belum ada pesan';
            const badge = statusBadge(conversation.vendorStatus);

            return (
              <Link
                key={conversation.id}
                href={`/beranda/chat/${conversation.id}`}
                className="hover:bg-accent/40 flex items-start gap-3 px-4 py-4 transition-colors sm:px-5"
              >
                <div className="bg-primary/12 text-primary flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                  {otherName.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-foreground truncate text-sm font-semibold">{otherName}</p>
                        {viewerRole === 'customer' && (
                          <Badge variant={badge.variant} className="px-2 py-0 text-[10px]">
                            {badge.label}
                          </Badge>
                        )}
                      </div>
                      <p className={cn('mt-1 truncate text-sm', conversation.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                        {preview}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className="text-muted-foreground text-xs">{formatTime(conversation.lastMessageAt)}</span>
                      {conversation.unreadCount > 0 && (
                        <span className="bg-primary text-primary-foreground inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold">
                          {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </Card>

      <Pagination pagination={pagination} basePath={basePath} searchParams={searchParams} itemLabel="percakapan" />
    </div>
  );
}
