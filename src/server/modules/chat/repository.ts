import { and, asc, desc, eq, gt, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import {
  conversations,
  messages,
  users,
  vendorProfiles,
  type ConversationRow,
  type MessageRow,
} from '@/server/db/schema';

export interface ConversationListRow {
  id: string;
  status: 'open' | 'blocked' | 'archived';
  lastMessageAt: Date | null;
  createdAt: Date;
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorUserId: string;
  vendorName: string;
  vendorSlug: string;
}

export interface ConversationContext {
  conversation: ConversationRow;
  customerName: string;
  vendorUserId: string;
  vendorName: string;
  vendorSlug: string;
}

export async function findConversation(
  customerId: string,
  vendorId: string,
): Promise<ConversationRow | null> {
  const [row] = await getDb()
    .select()
    .from(conversations)
    .where(and(eq(conversations.customerId, customerId), eq(conversations.vendorId, vendorId)))
    .limit(1);
  return row ?? null;
}

export async function createConversation(
  customerId: string,
  vendorId: string,
): Promise<ConversationRow> {
  const [row] = await getDb()
    .insert(conversations)
    .values({ customerId, vendorId })
    .onConflictDoNothing({
      target: [conversations.customerId, conversations.vendorId],
    })
    .returning();

  if (row) return row;

  const existing = await findConversation(customerId, vendorId);
  if (!existing) throw new Error('Conversation insert lost a race without an existing row.');
  return existing;
}

export async function findConversationContext(
  conversationId: string,
): Promise<ConversationContext | null> {
  const [row] = await getDb()
    .select({
      conversation: conversations,
      customerName: users.name,
      vendorUserId: vendorProfiles.userId,
      vendorName: vendorProfiles.name,
      vendorSlug: vendorProfiles.slug,
    })
    .from(conversations)
    .innerJoin(users, eq(conversations.customerId, users.id))
    .innerJoin(vendorProfiles, eq(conversations.vendorId, vendorProfiles.id))
    .where(eq(conversations.id, conversationId))
    .limit(1);
  return row ?? null;
}

export async function listConversationRows(userId: string): Promise<ConversationListRow[]> {
  return getDb()
    .select({
      id: conversations.id,
      status: conversations.status,
      lastMessageAt: conversations.lastMessageAt,
      createdAt: conversations.createdAt,
      customerId: conversations.customerId,
      customerName: users.name,
      vendorId: conversations.vendorId,
      vendorUserId: vendorProfiles.userId,
      vendorName: vendorProfiles.name,
      vendorSlug: vendorProfiles.slug,
    })
    .from(conversations)
    .innerJoin(users, eq(conversations.customerId, users.id))
    .innerJoin(vendorProfiles, eq(conversations.vendorId, vendorProfiles.id))
    .where(or(eq(conversations.customerId, userId), eq(vendorProfiles.userId, userId)))
    .orderBy(desc(conversations.lastMessageAt), desc(conversations.createdAt));
}

export async function listConversationRowsPage(
  userId: string,
  options: { limit: number; offset: number },
): Promise<ConversationListRow[]> {
  return getDb()
    .select({
      id: conversations.id,
      status: conversations.status,
      lastMessageAt: conversations.lastMessageAt,
      createdAt: conversations.createdAt,
      customerId: conversations.customerId,
      customerName: users.name,
      vendorId: conversations.vendorId,
      vendorUserId: vendorProfiles.userId,
      vendorName: vendorProfiles.name,
      vendorSlug: vendorProfiles.slug,
    })
    .from(conversations)
    .innerJoin(users, eq(conversations.customerId, users.id))
    .innerJoin(vendorProfiles, eq(conversations.vendorId, vendorProfiles.id))
    .where(
      and(
        or(eq(conversations.customerId, userId), eq(vendorProfiles.userId, userId)),
        sql`${conversations.lastMessageAt} is not null`,
      ),
    )
    .orderBy(desc(conversations.lastMessageAt), desc(conversations.createdAt))
    .limit(options.limit)
    .offset(options.offset);
}

export async function countConversations(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(conversations)
    .innerJoin(vendorProfiles, eq(conversations.vendorId, vendorProfiles.id))
    .where(
      and(
        or(eq(conversations.customerId, userId), eq(vendorProfiles.userId, userId)),
        sql`${conversations.lastMessageAt} is not null`,
      ),
    );
  return row?.total ?? 0;
}

export async function listMessages(
  conversationId: string,
  limit = 100,
): Promise<MessageRow[]> {
  const rows = await getDb()
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(limit);
  return rows.reverse();
}

export async function listMessagesAfter(
  conversationId: string,
  after: Date,
): Promise<MessageRow[]> {
  return getDb()
    .select()
    .from(messages)
    .where(and(eq(messages.conversationId, conversationId), gt(messages.createdAt, after)))
    .orderBy(asc(messages.createdAt), asc(messages.id));
}

export async function findMessageById(messageId: string): Promise<MessageRow | null> {
  const [row] = await getDb().select().from(messages).where(eq(messages.id, messageId)).limit(1);
  return row ?? null;
}

export async function getLastMessagesByConversationIds(
  conversationIds: string[],
): Promise<Map<string, MessageRow>> {
  const map = new Map<string, MessageRow>();
  if (conversationIds.length === 0) return map;

  const rows = await getDb()
    .select()
    .from(messages)
    .where(inArray(messages.conversationId, conversationIds))
    .orderBy(desc(messages.createdAt), desc(messages.id));

  for (const row of rows) {
    if (!map.has(row.conversationId)) map.set(row.conversationId, row);
  }
  return map;
}

export async function getUnreadCounts(
  userId: string,
  conversationIds: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (conversationIds.length === 0) return map;

  const rows = await getDb()
    .select({
      conversationId: messages.conversationId,
      total: sql<number>`count(*)::int`,
    })
    .from(messages)
    .where(
      and(
        inArray(messages.conversationId, conversationIds),
        isNull(messages.readAt),
        ne(messages.senderId, userId),
      ),
    )
    .groupBy(messages.conversationId);

  for (const row of rows) map.set(row.conversationId, row.total);
  return map;
}

export async function countUnreadTotal(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(messages)
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .innerJoin(vendorProfiles, eq(conversations.vendorId, vendorProfiles.id))
    .where(
      and(
        or(eq(conversations.customerId, userId), eq(vendorProfiles.userId, userId)),
        isNull(messages.readAt),
        ne(messages.senderId, userId),
      ),
    );
  return row?.total ?? 0;
}

export async function insertMessage(input: {
  conversationId: string;
  senderId: string;
  body: string;
  type?: 'text' | 'template' | 'location' | 'system';
}): Promise<MessageRow> {
  return getDb().transaction(async (tx) => {
    const [row] = await tx
      .insert(messages)
      .values({
        conversationId: input.conversationId,
        senderId: input.senderId,
        body: input.body,
        type: input.type ?? 'text',
      })
      .returning();

    await tx
      .update(conversations)
      .set({ lastMessageAt: row!.createdAt })
      .where(eq(conversations.id, input.conversationId));

    return row!;
  });
}

export async function markMessagesRead(
  conversationId: string,
  readerId: string,
): Promise<number> {
  const rows = await getDb()
    .update(messages)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messages.conversationId, conversationId),
        isNull(messages.readAt),
        ne(messages.senderId, readerId),
      ),
    )
    .returning({ id: messages.id });
  return rows.length;
}

export async function listReadReceiptIds(
  conversationId: string,
  senderId: string,
): Promise<string[]> {
  const rows = await getDb()
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.conversationId, conversationId),
        eq(messages.senderId, senderId),
        sql`${messages.readAt} is not null`,
      ),
    );
  return rows.map((row) => row.id);
}
