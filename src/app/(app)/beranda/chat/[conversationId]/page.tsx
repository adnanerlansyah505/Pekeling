import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { AppHeader } from '@/components/navigation/app-header';
import { MobileBottomNav } from '@/components/navigation/mobile-bottom-nav';
import { ChatThread } from '@/components/chat/chat-thread';
import { requireUser } from '@/server/auth/session';
import { getThread } from '@/server/modules/chat/service';
import { ApiError } from '@/server/http/errors';
import { homePathForRole } from '@/shared/routes';

export const metadata: Metadata = {
  title: 'Chat',
  description: 'Percakapan.',
  robots: { index: false, follow: false },
};

interface ChatThreadPageProps {
  params: Promise<{ conversationId: string }>;
}

export default async function ChatThreadPage({ params }: ChatThreadPageProps) {
  const user = await requireUser('/beranda/chat');
  if (user.role === 'admin') redirect(homePathForRole(user.role));

  const { conversationId } = await params;

  try {
    const thread = await getThread(conversationId, user.id);
    return (
      <div className="bg-background flex min-h-svh flex-col">
        <AppHeader user={user} />
        <ChatThread initialThread={thread} />
        <MobileBottomNav role={user.role} />
      </div>
    );
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_FOUND') notFound();
    if (error instanceof ApiError && error.code === 'FORBIDDEN') redirect('/beranda/chat');
    throw error;
  }
}
