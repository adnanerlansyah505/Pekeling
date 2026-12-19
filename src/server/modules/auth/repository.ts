import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { otpCodes, sessions, users, type UserRow } from '@/server/db/schema';
import type { OtpPurpose } from '@/server/otp/types';
import type { UserRole } from '@/shared/types';

/* -------------------------------------------------------------------------- */
/* Users                                                                      */
/* -------------------------------------------------------------------------- */

export async function findUserByPhone(phone: string): Promise<UserRow | null> {
  const [row] = await getDb()
    .select()
    .from(users)
    .where(and(eq(users.phone, phone), isNull(users.deletedAt)))
    .limit(1);
  return row ?? null;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const [row] = await getDb()
    .select()
    .from(users)
    .where(and(eq(users.id, id), isNull(users.deletedAt)))
    .limit(1);
  return row ?? null;
}

export async function insertUser(input: {
  phone: string;
  phoneVerifiedAt: Date | null;
  passwordHash: string | null;
  name: string;
  role: UserRole;
}): Promise<UserRow> {
  const [row] = await getDb().insert(users).values(input).returning();
  return row!;
}

export async function markPhoneVerified(userId: string): Promise<UserRow | null> {
  const [row] = await getDb()
    .update(users)
    .set({
      phoneVerifiedAt: sql`coalesce(${users.phoneVerifiedAt}, now())`,
      updatedAt: sql`now()`,
    })
    .where(eq(users.id, userId))
    .returning();
  return row ?? null;
}

export async function updateUserPassword(userId: string, passwordHash: string): Promise<void> {
  await getDb()
    .update(users)
    .set({ passwordHash, updatedAt: sql`now()` })
    .where(eq(users.id, userId));
}

/* -------------------------------------------------------------------------- */
/* Sessions                                                                   */
/* -------------------------------------------------------------------------- */

export async function insertSession(input: {
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  userAgent?: string | null;
  ip?: string | null;
}): Promise<void> {
  await getDb().insert(sessions).values(input);
}

export async function findSessionWithUser(refreshTokenHash: string) {
  const [row] = await getDb()
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.refreshTokenHash, refreshTokenHash), isNull(sessions.revokedAt)))
    .limit(1);
  return row ?? null;
}

export async function rotateSession(input: {
  sessionId: string;
  refreshTokenHash: string;
  expiresAt: Date;
}): Promise<void> {
  await getDb()
    .update(sessions)
    .set({
      refreshTokenHash: input.refreshTokenHash,
      expiresAt: input.expiresAt,
      lastUsedAt: sql`now()`,
    })
    .where(eq(sessions.id, input.sessionId));
}

export async function revokeSession(sessionId: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));
}

export async function revokeSessionByHash(refreshTokenHash: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(sessions.refreshTokenHash, refreshTokenHash), isNull(sessions.revokedAt)));
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
}

/* -------------------------------------------------------------------------- */
/* OTP codes                                                                  */
/* -------------------------------------------------------------------------- */

export async function invalidateOtpCodes(phone: string, purpose: OtpPurpose): Promise<void> {
  await getDb()
    .update(otpCodes)
    .set({ consumedAt: sql`now()` })
    .where(
      and(
        eq(otpCodes.phone, phone),
        eq(otpCodes.purpose, purpose),
        isNull(otpCodes.consumedAt),
      ),
    );
}

export async function insertOtpCode(input: {
  phone: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: Date;
}): Promise<{ id: string }> {
  const [row] = await getDb()
    .insert(otpCodes)
    .values(input)
    .returning({ id: otpCodes.id });

  return row!;
}

export async function invalidateOtpCode(id: string): Promise<void> {
  await getDb()
    .update(otpCodes)
    .set({ consumedAt: sql`now()` })
    .where(and(eq(otpCodes.id, id), isNull(otpCodes.consumedAt)));
}

export async function findLatestOtpCode(
  phone: string,
  purpose: OtpPurpose,
): Promise<typeof otpCodes.$inferSelect | null> {
  const [row] = await getDb()
    .select()
    .from(otpCodes)
    .where(
      and(
        eq(otpCodes.phone, phone),
        eq(otpCodes.purpose, purpose),
        isNull(otpCodes.consumedAt),
      ),
    )
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);
  return row ?? null;
}

export async function incrementOtpAttempts(id: string): Promise<void> {
  await getDb()
    .update(otpCodes)
    .set({ attempts: sql`${otpCodes.attempts} + 1` })
    .where(eq(otpCodes.id, id));
}

export async function consumeOtpCode(id: string): Promise<void> {
  await getDb()
    .update(otpCodes)
    .set({ consumedAt: sql`now()` })
    .where(and(eq(otpCodes.id, id), isNull(otpCodes.consumedAt)));
}

export async function latestOtpCodeAt(
  phone: string,
  purpose: OtpPurpose,
): Promise<Date | null> {
  const [row] = await getDb()
    .select({ createdAt: otpCodes.createdAt })
    .from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), eq(otpCodes.purpose, purpose)))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);
  return row?.createdAt ?? null;
}
