import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AppHeader } from '@/components/navigation/app-header';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import { ChatInbox } from '@/components/chat/chat-inbox';
import { requireUser } from '@/server/auth/session';
import { listInbox } from '@/server/modules/chat/service';
import { buildPageHref, parsePageParam } from '@/shared/pagination';
import { CHAT_PAGE_SIZE } from '@/shared/chat';
import { homePathForRole } from '@/shared/routes';

export const metadata: Metadata = {
  title: 'Chat',
  description: 'Percakapan dengan pembeli atau pedagang.',
  robots: { index: false, follow: false },
};

interface ChatPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ChatPage({ searchParams }: ChatPageProps) {
  const user = await requireUser('/beranda/chat');
  if (user.role === 'admin') redirect(homePathForRole(user.role));

  const params = await searchParams;
  const requestedPage = parsePageParam(params.page);
  const inbox = await listInbox(user.id, { page: requestedPage, pageSize: CHAT_PAGE_SIZE });

  if (inbox.pagination.totalItems === 0 && requestedPage > 1) {
    redirect(buildPageHref('/beranda/chat', params, 1));
  }
  if (inbox.pagination.page !== requestedPage) {
    redirect(buildPageHref('/beranda/chat', params, inbox.pagination.page));
  }

  const viewerRole = user.role === 'vendor' ? 'vendor' : 'customer';

  return (
    <div className="bg-background min-h-svh">
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-[81rem] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:pb-10">
        <div className="mb-6">
          <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">Pesan</p>
          <h1 className="text-foreground mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Chat</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            {viewerRole === 'customer'
              ? 'Lihat percakapan dengan pedagang. Chat baru hanya bisa dimulai saat pedagang sedang jualan atau terakhir terlihat.'
              : 'Balas pesan pembeli. Kamu tetap bisa membalas meski sesi jualan sudah selesai.'}
          </p>
        </div>

        <ChatInbox
          conversations={inbox.conversations}
          pagination={inbox.pagination}
          basePath="/beranda/chat"
          searchParams={params}
          viewerRole={viewerRole}
        />
      </main>
      <MobileBottomNav role={user.role} />
    </div>
  );
}
