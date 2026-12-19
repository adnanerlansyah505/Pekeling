'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Send } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type { ChatConversationDto, ChatMessageDto, ChatThreadDto } from '@/shared/chat';
import { CHAT_TEMPLATES } from '@/shared/chat';

interface ChatThreadProps {
  initialThread: ChatThreadDto;
}

function formatMessageTime(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}

function formatDayLabel(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso));
}

function dayKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

function vendorStatusBadge(status: ChatConversationDto['vendorStatus']) {
  switch (status) {
    case 'live':
      return { label: 'Sedang jualan', variant: 'success' as const };
    case 'last_known':
      return { label: 'Terakhir terlihat', variant: 'secondary' as const };
    default:
      return { label: 'Sedang tutup', variant: 'outline' as const };
  }
}

function mergeMessages(current: ChatMessageDto[], incoming: ChatMessageDto[]): ChatMessageDto[] {
  if (incoming.length === 0) return current;
  const map = new Map(current.map((m) => [m.id, m]));
  for (const message of incoming) map.set(message.id, message);
  return Array.from(map.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export function ChatThread({ initialThread }: ChatThreadProps) {
  const [conversation, setConversation] = useState(initialThread.conversation);
  const [messages, setMessages] = useState(initialThread.messages);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionNote, setConnectionNote] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const shouldStickRef = useRef(true);
  const seenIdsRef = useRef(new Set(initialThread.messages.map((m) => m.id)));

  const otherName = conversation.viewerRole === 'customer' ? conversation.vendor.name : conversation.customer.name;
  const otherHref = conversation.viewerRole === 'customer' ? `/pedagang/${conversation.vendor.slug}` : null;

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  useEffect(() => {
    scrollToBottom('auto');
  }, [scrollToBottom]);

  useEffect(() => {
    const node = listRef.current;
    if (!node) return;
    const onScroll = () => {
      const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
      shouldStickRef.current = distance < 120;
    };
    node.addEventListener('scroll', onScroll);
    return () => node.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (shouldStickRef.current) scrollToBottom('smooth');
  }, [messages, scrollToBottom]);

  const markRead = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    const hasUnreadIncoming = messages.some((m) => !m.mine && !m.readAt);
    if (!hasUnreadIncoming) return;
    try {
      await api.post(`/api/chat/conversations/${conversation.id}/read`);
    } catch {
      // read receipt will retry on next poll/event
    }
  }, [conversation.id, messages]);

  useEffect(() => {
    void markRead();
  }, [markRead]);

  const applySnapshot = useCallback((thread: ChatThreadDto) => {
    setConversation(thread.conversation);
    setMessages((current) => {
      const merged = mergeMessages(current, thread.messages);
      const byId = new Map(merged.map((m) => [m.id, m]));
      const ordered = thread.messages.map((m) => byId.get(m.id) ?? m);
      for (const m of merged) {
        if (!ordered.some((x) => x.id === m.id)) ordered.push(m);
      }
      ordered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      return ordered;
    });
    for (const m of thread.messages) seenIdsRef.current.add(m.id);
  }, []);

  const applyReadReceipts = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    setMessages((current) =>
      current.map((m) => (idSet.has(m.id) ? { ...m, readAt: m.readAt ?? new Date().toISOString() } : m)),
    );
  }, []);

  useEffect(() => {
    let closed = false;
    let es: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let failures = 0;

    const stopPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    };

    const startPolling = () => {
      if (pollTimer || closed) return;
      setConnectionNote('Koneksi realtime terganggu. Memperbarui otomatis setiap beberapa detik.');
      const poll = async () => {
        try {
          const thread = await api.get<ChatThreadDto>(`/api/chat/conversations/${conversation.id}`);
          if (closed) return;
          applySnapshot(thread);
        } catch {
          // keep polling
        }
      };
      void poll();
      pollTimer = setInterval(() => {
        void poll();
      }, 5000);
    };

    const startSse = () => {
      if (closed || typeof window === 'undefined') return;
      if (typeof EventSource === 'undefined') {
        startPolling();
        return;
      }

      try {
        es = new EventSource(`/api/chat/conversations/${conversation.id}/events`);
      } catch {
        startPolling();
        return;
      }

      es.addEventListener('snapshot', (event) => {
        failures = 0;
        setConnectionNote(null);
        try {
          const data = JSON.parse((event as MessageEvent).data) as {
            conversation: ChatConversationDto;
            messages: ChatMessageDto[];
            readReceiptIds: string[];
          };
          applySnapshot({ conversation: data.conversation, messages: data.messages });
          applyReadReceipts(data.readReceiptIds ?? []);
        } catch {
          // ignore bad event
        }
      });

      es.addEventListener('message.created', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { messages: ChatMessageDto[] };
          setMessages((current) => mergeMessages(current, data.messages ?? []));
          for (const m of data.messages ?? []) seenIdsRef.current.add(m.id);
        } catch {
          // ignore
        }
      });

      es.addEventListener('read.updated', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { readReceiptIds: string[] };
          applyReadReceipts(data.readReceiptIds ?? []);
        } catch {
          // ignore
        }
      });

      es.addEventListener('conversation.updated', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { conversation: ChatConversationDto };
          setConversation(data.conversation);
        } catch {
          // ignore
        }
      });

      es.onerror = async () => {
        failures += 1;
        if (failures <= 1) {
          try {
            await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
          } catch {
            // ignore
          }
          return;
        }
        es?.close();
        es = null;
        startPolling();
      };
    };

    startSse();

    return () => {
      closed = true;
      es?.close();
      stopPolling();
    };
  }, [conversation.id, applyReadReceipts, applySnapshot]);

  async function send() {
    const body = draft.trim();
    if (!body || pending || !conversation.canSend) return;
    setPending(true);
    setError(null);
    try {
      const result = await api.post<{ message: ChatMessageDto }>(
        `/api/chat/conversations/${conversation.id}/messages`,
        { body, type: 'text' },
      );
      setDraft('');
      setMessages((current) => mergeMessages(current, [result.message]));
      seenIdsRef.current.add(result.message.id);
      shouldStickRef.current = true;
      scrollToBottom('smooth');
    } catch (caught) {
      if (caught instanceof ApiClientError && (caught.code === 'FORBIDDEN' || caught.status === 403)) {
        // refresh status
        try {
          const thread = await api.get<ChatThreadDto>(`/api/chat/conversations/${conversation.id}`);
          applySnapshot(thread);
        } catch {
          // ignore
        }
      }
      setError(caught instanceof ApiClientError ? caught.message : 'Gagal mengirim pesan.');
    } finally {
      setPending(false);
    }
  }

  const status = vendorStatusBadge(conversation.vendorStatus);
  const showClosedBanner = conversation.viewerRole === 'customer' && !conversation.canSend;

  const grouped = useMemo(() => {
    const groups: Array<{ key: string; label: string; items: ChatMessageDto[] }> = [];
    for (const message of messages) {
      const key = dayKey(message.createdAt);
      const last = groups[groups.length - 1];
      if (!last || last.key !== key) {
        groups.push({ key, label: formatDayLabel(message.createdAt), items: [message] });
      } else {
        last.items.push(message);
      }
    }
    return groups;
  }, [messages]);

  return (
    <div className="mx-auto flex w-full max-w-[81rem] flex-1 flex-col px-4 pt-4 pb-20 sm:px-6 lg:pb-6">
      <div className="mb-4 flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Kembali ke daftar chat">
          <Link href="/beranda/chat">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {otherHref ? (
              <Link href={otherHref} className="text-foreground truncate text-lg font-bold hover:underline">
                {otherName}
              </Link>
            ) : (
              <h1 className="text-foreground truncate text-lg font-bold">{otherName}</h1>
            )}
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="text-muted-foreground text-xs">
            {conversation.viewerRole === 'customer' ? 'Percakapan dengan pedagang.' : 'Percakapan dengan pembeli.'}
          </p>
        </div>
      </div>

      {showClosedBanner && (
        <Alert variant="warning" className="mb-4">
          <AlertTitle>Pedagang sedang tutup</AlertTitle>
          <AlertDescription>
            {conversation.sendDisabledReason ?? 'Kamu masih bisa membaca percakapan ini, tetapi belum bisa mengirim pesan.'}
          </AlertDescription>
        </Alert>
      )}

      {connectionNote && (
        <p className="text-muted-foreground mb-3 text-xs" role="status">
          {connectionNote}
        </p>
      )}

      <Card className="flex min-h-[55vh] flex-1 flex-col overflow-hidden">
        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {messages.length === 0 ? (
            <div className="flex h-full min-h-48 items-center justify-center text-center">
              <div>
                <p className="text-foreground text-sm font-medium">Belum ada pesan</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  Kirim pesan pertama untuk mulai percakapan.
                </p>
              </div>
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.key} className="space-y-3">
                <div className="flex justify-center">
                  <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-[11px] font-medium">
                    {group.label}
                  </span>
                </div>
                {group.items.map((message) => (
                  <div key={message.id} className={cn('flex', message.mine ? 'justify-end' : 'justify-start')}>
                    <div
                      className={cn(
                        'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-xs sm:max-w-[70%]',
                        message.mine
                          ? 'bg-primary text-primary-foreground rounded-br-md'
                          : 'bg-muted text-foreground rounded-bl-md',
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.body}</p>
                      <div
                        className={cn(
                          'mt-1 flex items-center gap-2 text-[11px]',
                          message.mine ? 'text-primary-foreground/80 justify-end' : 'text-muted-foreground',
                        )}
                      >
                        <span>{formatMessageTime(message.createdAt)}</span>
                        {message.mine && <span>{message.readAt ? 'Dibaca' : 'Terkirim'}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-border border-t p-3 sm:p-4">
          {error && (
            <p className="text-destructive mb-3 text-sm" role="status">
              {error}
            </p>
          )}

          {conversation.canSend && (
            <div className="mb-3 flex flex-wrap gap-2">
              {CHAT_TEMPLATES.map((template) => (
                <button
                  key={template}
                  type="button"
                  className="border-border bg-background text-foreground hover:bg-accent rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                  onClick={() => setDraft(template)}
                >
                  {template}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2">
            <label htmlFor="chat-message" className="sr-only">
              Tulis pesan
            </label>
            <textarea
              id="chat-message"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={conversation.canSend ? 'Tulis pesan...' : 'Chat tidak tersedia saat ini.'}
              disabled={!conversation.canSend || pending}
              rows={2}
              maxLength={1000}
              className="border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-11 w-full rounded-xl border px-4 py-3 text-sm shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <Button
              type="button"
              size="icon"
              aria-label="Kirim pesan"
              onClick={() => void send()}
              disabled={!conversation.canSend || pending || draft.trim().length === 0}
            >
              <Send />
            </Button>
          </div>
          <div className="text-muted-foreground mt-2 flex items-center justify-between gap-3 text-xs">
            <span>{conversation.canSend ? 'Enter untuk kirim, Shift+Enter untuk baris baru.' : conversation.sendDisabledReason ?? 'Pesan tidak bisa dikirim.'}</span>
            <span>{draft.length}/1000</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
