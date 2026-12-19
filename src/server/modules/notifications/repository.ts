import { and, desc, eq, isNull } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import {
  follows,
  notificationPrefs,
  notifications,
  pushSubscriptions,
  vendorProfiles,
  type NotificationPrefRow,
  type NotificationRow,
} from '@/server/db/schema';

/* -------------------------------------------------------------------------- */
/* Follows                                                                    */
/* -------------------------------------------------------------------------- */

export async function isFollowing(customerId: string, vendorId: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ customerId: follows.customerId })
    .from(follows)
    .where(and(eq(follows.customerId, customerId), eq(follows.vendorId, vendorId)))
    .limit(1);
  return Boolean(row);
}

export async function follow(customerId: string, vendorId: string): Promise<void> {
  await getDb().insert(follows).values({ customerId, vendorId }).onConflictDoNothing();
}

export async function unfollow(customerId: string, vendorId: string): Promise<void> {
  await getDb()
    .delete(follows)
    .where(and(eq(follows.customerId, customerId), eq(follows.vendorId, vendorId)));
}

export async function listFollowedVendors(customerId: string) {
  return getDb()
    .select({
      vendorId: vendorProfiles.id,
      slug: vendorProfiles.slug,
      name: vendorProfiles.name,
      followedAt: follows.createdAt,
    })
    .from(follows)
    .innerJoin(vendorProfiles, eq(follows.vendorId, vendorProfiles.id))
    .where(and(eq(follows.customerId, customerId), isNull(vendorProfiles.deletedAt)))
    .orderBy(desc(follows.createdAt));
}

/* -------------------------------------------------------------------------- */
/* Preferences                                                                */
/* -------------------------------------------------------------------------- */

export async function getPreferences(userId: string): Promise<NotificationPrefRow | null> {
  const [row] = await getDb()
    .select()
    .from(notificationPrefs)
    .where(eq(notificationPrefs.userId, userId))
    .limit(1);
  return row ?? null;
}

export async function upsertPreferences(
  userId: string,
  input: Partial<Omit<NotificationPrefRow, 'userId' | 'updatedAt'>>,
): Promise<NotificationPrefRow> {
  const [row] = await getDb()
    .insert(notificationPrefs)
    .values({ userId, ...input })
    .onConflictDoUpdate({
      target: notificationPrefs.userId,
      set: { ...input, updatedAt: new Date() },
    })
    .returning();
  return row!;
}

/* -------------------------------------------------------------------------- */
/* Inbox                                                                      */
/* -------------------------------------------------------------------------- */

export async function listNotifications(userId: string, limit = 30): Promise<NotificationRow[]> {
  return getDb()
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
): Promise<void> {
  await getDb()
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await getDb()
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

/* -------------------------------------------------------------------------- */
/* Push subscriptions                                                         */
/* -------------------------------------------------------------------------- */

export async function upsertPushSubscription(input: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
}): Promise<void> {
  await getDb()
    .insert(pushSubscriptions)
    .values(input)
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId: input.userId,
        p256dh: input.p256dh,
        auth: input.auth,
        userAgent: input.userAgent ?? null,
        lastUsedAt: new Date(),
      },
    });
}

export async function deletePushSubscription(endpoint: string): Promise<void> {
  await getDb().delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
}
