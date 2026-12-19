import { ApiError } from '@/server/http/errors';
import type { NotificationPrefRow } from '@/server/db/schema';
import * as repo from './repository';

export interface PreferencesView {
  radiusM: number;
  quietStart: string;
  quietEnd: string;
  digestMode: boolean;
  toggles: Record<string, boolean>;
}

export const DEFAULT_PREFERENCES: PreferencesView = {
  radiusM: 500,
  quietStart: '21:00',
  quietEnd: '06:00',
  digestMode: false,
  toggles: {},
};

const MIN_RADIUS = 500;
const MAX_RADIUS = 5000;

export async function followVendor(customerId: string, vendorId: string): Promise<void> {
  await repo.follow(customerId, vendorId);
}

export async function unfollowVendor(customerId: string, vendorId: string): Promise<void> {
  await repo.unfollow(customerId, vendorId);
}

export async function listFollowing(customerId: string) {
  return repo.listFollowedVendors(customerId);
}

export async function getPreferences(userId: string): Promise<PreferencesView> {
  const row = await repo.getPreferences(userId);
  if (!row) return DEFAULT_PREFERENCES;

  return {
    radiusM: row.radiusM,
    quietStart: row.quietStart.slice(0, 5),
    quietEnd: row.quietEnd.slice(0, 5),
    digestMode: row.digestMode,
    toggles: row.toggles,
  };
}

export async function updatePreferences(
  userId: string,
  input: Partial<PreferencesView>,
): Promise<PreferencesView> {
  if (
    input.radiusM !== undefined &&
    (input.radiusM < MIN_RADIUS || input.radiusM > MAX_RADIUS)
  ) {
    throw new ApiError(
      'VALIDATION_ERROR',
      `Radius harus antara ${MIN_RADIUS} dan ${MAX_RADIUS} meter.`,
    );
  }

  const current = (await repo.getPreferences(userId)) as NotificationPrefRow | null;
  const merged: PreferencesView = {
    ...DEFAULT_PREFERENCES,
    ...(current
      ? {
          radiusM: current.radiusM,
          quietStart: current.quietStart.slice(0, 5),
          quietEnd: current.quietEnd.slice(0, 5),
          digestMode: current.digestMode,
          toggles: current.toggles,
        }
      : {}),
    ...input,
  };

  const row = await repo.upsertPreferences(userId, {
    radiusM: merged.radiusM,
    quietStart: `${merged.quietStart.slice(0, 5)}:00`,
    quietEnd: `${merged.quietEnd.slice(0, 5)}:00`,
    digestMode: merged.digestMode,
    toggles: merged.toggles,
  });

  return {
    radiusM: row.radiusM,
    quietStart: row.quietStart.slice(0, 5),
    quietEnd: row.quietEnd.slice(0, 5),
    digestMode: row.digestMode,
    toggles: row.toggles,
  };
}

export async function listInbox(userId: string, limit = 30) {
  return repo.listNotifications(userId, limit);
}

export async function markRead(userId: string, notificationId: string): Promise<void> {
  await repo.markNotificationRead(userId, notificationId);
}

export async function markAllRead(userId: string): Promise<void> {
  await repo.markAllNotificationsRead(userId);
}

export async function registerPushSubscription(input: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
}): Promise<void> {
  await repo.upsertPushSubscription(input);
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  await repo.deletePushSubscription(endpoint);
}
