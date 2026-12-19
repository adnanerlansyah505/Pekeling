import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { getDb } from '@/server/db/client';
import {
  categories,
  locationPings,
  users,
  vendorProfiles,
  vendorRatingAggregates,
  vendorSessions,
} from '@/server/db/schema';
import type { SessionState } from './domain';

/* -------------------------------------------------------------------------- */
/* Shared SQL fragments                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Mirrors the `vendor_live` view defined in `0003_live.sql`. The view is the
 * database-facing source of truth; this fragment lets Drizzle reuse it inside
 * typed joins without duplicating the thresholds in two places in the app.
 */
const stateSql = sql<SessionState>`
  CASE
    WHEN ${vendorSessions.endedAt} IS NOT NULL THEN 'closed'
    WHEN ${vendorSessions.expectedCloseAt} IS NOT NULL
      AND now() >= ${vendorSessions.expectedCloseAt} THEN 'closed'
    WHEN now() - ${vendorSessions.startedAt} >= interval '18 hours' THEN 'closed'
    WHEN now() - ${vendorSessions.lastPingAt} <= interval '2 minutes' THEN 'live'
    WHEN now() - ${vendorSessions.lastPingAt} <= interval '15 minutes' THEN 'last_known'
    ELSE 'inactive'
  END
`;

const ageSecondsSql = sql<number>`
  GREATEST(0, EXTRACT(EPOCH FROM (now() - ${vendorSessions.lastPingAt})))::int
`;

const latitudeSql = sql<number>`ST_Y(${vendorSessions.position}::geometry)`;
const longitudeSql = sql<number>`ST_X(${vendorSessions.position}::geometry)`;

function distanceSql(latitude: number, longitude: number) {
  return sql<number>`ST_Distance(
    ${vendorSessions.position},
    ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
  )`;
}

function withinRadiusSql(latitude: number, longitude: number, radiusMeters: number) {
  return sql<boolean>`ST_DWithin(
    ${vendorSessions.position},
    ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
    ${radiusMeters}
  )`;
}

const parentCategory = alias(categories, 'parent_category');

/* -------------------------------------------------------------------------- */
/* Read models                                                                */
/* -------------------------------------------------------------------------- */

export interface SessionSummary {
  sessionId: string;
  vendorId: string;
  state: SessionState;
  ageSeconds: number;
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  areaRadiusM: number | null;
  landmark: string | null;
  startedAt: Date;
  lastPingAt: Date;
  expectedCloseAt: Date | null;
  endedAt: Date | null;
  positionMode: 'auto' | 'manual';
  movement: 'moving' | 'stopped' | 'unknown';
  speedMps: number | null;
}

export interface NearbyVendorRow extends SessionSummary {
  vendorId: string;
  slug: string;
  name: string;
  bio: string | null;
  about: string | null;
  fixedSpot: string | null;
  operatingArea: string | null;
  status: 'pending' | 'approved' | 'suspended';
  categoryName: string | null;
  categoryGroup: string | null;
  categoryIcon: string | null;
  distanceMeters: number;
  reviewCount: number | null;
  rawMean: string | null;
  phone: string | null;
}

const sessionSelect = {
  sessionId: vendorSessions.id,
  vendorId: vendorSessions.vendorId,
  state: stateSql,
  ageSeconds: ageSecondsSql,
  latitude: latitudeSql,
  longitude: longitudeSql,
  accuracyM: vendorSessions.accuracyM,
  areaRadiusM: vendorSessions.areaRadiusM,
  landmark: vendorSessions.landmark,
  startedAt: vendorSessions.startedAt,
  lastPingAt: vendorSessions.lastPingAt,
  expectedCloseAt: vendorSessions.expectedCloseAt,
  endedAt: vendorSessions.endedAt,
  positionMode: vendorSessions.positionMode,
  movement: vendorSessions.movement,
  speedMps: vendorSessions.speedMps,
};

/* -------------------------------------------------------------------------- */
/* Queries                                                                    */
/* -------------------------------------------------------------------------- */

/** Vendors visible on the map within `radiusMeters`, live-first then distance. */
export async function nearby(input: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
}): Promise<NearbyVendorRow[]> {
  const { latitude, longitude, radiusMeters } = input;

  return getDb()
    .select({
      ...sessionSelect,
      vendorId: vendorProfiles.id,
      slug: vendorProfiles.slug,
      name: vendorProfiles.name,
      bio: vendorProfiles.bio,
      about: vendorProfiles.about,
      fixedSpot: vendorProfiles.fixedSpot,
      operatingArea: vendorProfiles.operatingArea,
      status: vendorProfiles.status,
      categoryName: categories.name,
      categoryGroup: parentCategory.name,
      categoryIcon: categories.icon,
      distanceMeters: distanceSql(latitude, longitude),
      reviewCount: vendorRatingAggregates.reviewCount,
      rawMean: vendorRatingAggregates.rawMean,
      phone: users.phone,
    })
    .from(vendorSessions)
    .innerJoin(vendorProfiles, eq(vendorSessions.vendorId, vendorProfiles.id))
    .innerJoin(users, eq(vendorProfiles.userId, users.id))
    .leftJoin(categories, eq(vendorProfiles.categoryId, categories.id))
    .leftJoin(parentCategory, eq(categories.parentId, parentCategory.id))
    .leftJoin(vendorRatingAggregates, eq(vendorRatingAggregates.vendorId, vendorProfiles.id))
    .where(
      and(
        eq(vendorProfiles.status, 'approved'),
        isNull(vendorProfiles.deletedAt),
        isNull(vendorSessions.endedAt),
        sql`(${vendorSessions.expectedCloseAt} IS NULL OR now() < ${vendorSessions.expectedCloseAt})`,
        sql`now() - ${vendorSessions.startedAt} < interval '18 hours'`,
        sql`now() - ${vendorSessions.lastPingAt} <= interval '15 minutes'`,
        withinRadiusSql(latitude, longitude, radiusMeters),
      ),
    )
    .orderBy(
      sql`CASE WHEN now() - ${vendorSessions.lastPingAt} <= interval '2 minutes' THEN 0 ELSE 1 END`,
      distanceSql(latitude, longitude),
    );
}

/** The open session for a vendor, if any. */
export async function findOpenSessionByVendor(vendorId: string): Promise<SessionSummary | null> {
  const [row] = await getDb()
    .select(sessionSelect)
    .from(vendorSessions)
    .where(and(eq(vendorSessions.vendorId, vendorId), isNull(vendorSessions.endedAt)))
    .orderBy(desc(vendorSessions.startedAt))
    .limit(1);
  return row ?? null;
}

/** Latest session (open or closed) — used by the vendor detail page. */
export async function findLatestSessionByVendor(vendorId: string): Promise<SessionSummary | null> {
  const [row] = await getDb()
    .select(sessionSelect)
    .from(vendorSessions)
    .where(eq(vendorSessions.vendorId, vendorId))
    .orderBy(desc(vendorSessions.startedAt))
    .limit(1);
  return row ?? null;
}

export async function findSessionById(sessionId: string): Promise<SessionSummary | null> {
  const [row] = await getDb()
    .select(sessionSelect)
    .from(vendorSessions)
    .where(eq(vendorSessions.id, sessionId))
    .limit(1);
  return row ?? null;
}

export async function endActiveSessionsByVendor(input: {
  vendorId: string;
  reason: 'manual' | 'auto_close' | 'cap_12h' | 'system';
}): Promise<number> {
  const rows = await getDb()
    .update(vendorSessions)
    .set({ endedAt: sql`now()`, endReason: input.reason })
    .where(and(eq(vendorSessions.vendorId, input.vendorId), isNull(vendorSessions.endedAt)))
    .returning({ id: vendorSessions.id });
  return rows.length;
}


/**
 * Batch version for list screens. One query for the whole page keeps favorites
 * pagination free of N+1 lookups while preserving the same freshness rules.
 */
export async function findLatestSessionsByVendorIds(
  vendorIds: string[],
): Promise<Map<string, SessionSummary>> {
  const sessions = new Map<string, SessionSummary>();
  if (vendorIds.length === 0) return sessions;

  const rows = await getDb()
    .select(sessionSelect)
    .from(vendorSessions)
    .where(inArray(vendorSessions.vendorId, vendorIds))
    .orderBy(asc(vendorSessions.vendorId), desc(vendorSessions.startedAt));

  for (const row of rows) {
    if (sessions.has(row.vendorId)) continue;
    sessions.set(row.vendorId, row);
  }

  return sessions;
}

/* -------------------------------------------------------------------------- */
/* Writes                                                                     */
/* -------------------------------------------------------------------------- */

function pointWkt(latitude: number, longitude: number) {
  // The custom geography type is mapped to a string; the SQL expression is the
  // actual value PostGIS receives. The cast keeps Drizzle's insert types happy.
  return sql`ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography` as unknown as string;
}

export async function startSession(input: {
  vendorId: string;
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  areaRadiusM?: number | null;
  landmark?: string | null;
  expectedCloseAt?: Date | null;
}): Promise<string> {
  const [row] = await getDb()
    .insert(vendorSessions)
    .values({
      vendorId: input.vendorId,
      position: pointWkt(input.latitude, input.longitude),
      accuracyM: input.accuracyM ?? null,
      areaRadiusM: input.areaRadiusM ?? null,
      landmark: input.landmark ?? null,
      expectedCloseAt: input.expectedCloseAt ?? null,
      lastPingAt: new Date(),
      visibility: 'foreground',
    })
    .returning({ id: vendorSessions.id });

  return row!.id;
}

export async function updateSessionLocation(input: {
  sessionId: string;
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  areaRadiusM?: number | null;
  landmark?: string | null;
}): Promise<boolean> {
  const position = pointWkt(input.latitude, input.longitude);
  const rows = await getDb()
    .update(vendorSessions)
    .set({
      position,
      accuracyM: input.accuracyM ?? null,
      areaRadiusM: input.areaRadiusM ?? null,
      landmark: input.landmark ?? null,
      positionMode: 'manual',
      movement: 'unknown',
      speedMps: null,
      lastPingAt: sql`now()`,
    })
    .where(and(eq(vendorSessions.id, input.sessionId), isNull(vendorSessions.endedAt)))
    .returning({ id: vendorSessions.id });

  if (rows.length === 0) return false;

  await getDb().insert(locationPings).values({
    sessionId: input.sessionId,
    position,
    accuracyM: input.accuracyM ?? null,
  });

  return true;
}

/** Updates the hot session row and appends the cold trail in one transaction. */
export async function recordPing(input: {
  sessionId: string;
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  batteryLevel?: number | null;
  movement: 'moving' | 'stopped' | 'unknown';
  speedMps?: number | null;
  updatePosition: boolean;
}): Promise<void> {
  const position = pointWkt(input.latitude, input.longitude);

  await getDb().transaction(async (tx) => {
    const updated = await tx
      .update(vendorSessions)
      .set({
        ...(input.updatePosition
          ? {
              position,
              accuracyM: input.accuracyM ?? null,
            }
          : {}),
        movement: input.movement,
        speedMps: input.speedMps ?? null,
        batteryLevel: input.batteryLevel ?? null,
        lastPingAt: sql`now()`,
      })
      .where(and(eq(vendorSessions.id, input.sessionId), isNull(vendorSessions.endedAt)))
      .returning({ id: vendorSessions.id });

    // Do not append trail rows to a session that already ended.
    if (updated.length === 0) return;

    await tx.insert(locationPings).values({
      sessionId: input.sessionId,
      position,
      accuracyM: input.accuracyM ?? null,
      batteryLevel: input.batteryLevel ?? null,
    });
  });
}

export async function enableAutoFollow(input: {
  sessionId: string;
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  movement: 'moving' | 'stopped' | 'unknown';
  speedMps?: number | null;
}): Promise<boolean> {
  const position = pointWkt(input.latitude, input.longitude);
  const rows = await getDb()
    .update(vendorSessions)
    .set({
      position,
      accuracyM: input.accuracyM ?? null,
      positionMode: 'auto',
      movement: input.movement,
      speedMps: input.speedMps ?? null,
      lastPingAt: sql`now()`,
    })
    .where(and(eq(vendorSessions.id, input.sessionId), isNull(vendorSessions.endedAt)))
    .returning({ id: vendorSessions.id });

  if (rows.length === 0) return false;

  await getDb().insert(locationPings).values({
    sessionId: input.sessionId,
    position,
    accuracyM: input.accuracyM ?? null,
  });

  return true;
}

export async function endSession(input: {
  sessionId: string;
  reason: 'manual' | 'auto_close' | 'cap_12h' | 'system';
}): Promise<void> {
  await getDb()
    .update(vendorSessions)
    .set({ endedAt: sql`now()`, endReason: input.reason })
    .where(and(eq(vendorSessions.id, input.sessionId), isNull(vendorSessions.endedAt)));
}
