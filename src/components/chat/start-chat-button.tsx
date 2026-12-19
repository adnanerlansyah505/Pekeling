'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api, ApiClientError } from '@/lib/api-client';
import type { ChatConversationDto } from '@/shared/chat';

interface StartChatButtonProps {
  vendorSlug: string;
  viewerRole: 'customer' | 'vendor' | 'admin' | null;
  loginNext: string;
  className?: string;
  size?: 'default' | 'sm' | 'lg' | 'icon' | 'pill';
  fullWidth?: boolean;
  label?: string;
}

export function StartChatButton({
  vendorSlug,
  viewerRole,
  loginNext,
  className,
  size = 'default',
  fullWidth = false,
  label = 'Chat',
}: StartChatButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function openChat() {
    if (!viewerRole) {
      router.push(`/masuk?next=${encodeURIComponent(loginNext)}`);
      return;
    }
    if (viewerRole !== 'customer') {
      setNotice('Chat dengan pedagang ini tersedia untuk akun pembeli.');
      return;
    }

    setPending(true);
    setNotice(null);
    try {
      const result = await api.post<{ conversation: ChatConversationDto }>('/api/chat/conversations', {
        vendorSlug,
      });
      router.push(`/beranda/chat/${result.conversation.id}`);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 401) {
          router.push(`/masuk?next=${encodeURIComponent(loginNext)}`);
          return;
        }
        setNotice(error.message);
      } else {
        setNotice('Gagal membuka chat. Coba lagi.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={fullWidth ? 'w-full' : undefined}>
      <Button
        type="button"
        variant="outline"
        size={size}
        className={className}
        onClick={() => void openChat()}
        disabled={pending}
      >
        <MessageCircle className="size-4" />
        {pending ? 'Membuka...' : label}
      </Button>
      {notice && (
        <p className="text-muted-foreground mt-2 text-xs leading-relaxed" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
