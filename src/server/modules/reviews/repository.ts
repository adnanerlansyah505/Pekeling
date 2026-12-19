import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import {
  reviewTags,
  reviews,
  tags,
  vendorInteractions,
  vendorRatingAggregates,
  type ReviewRow,
} from '@/server/db/schema';
import { bayesianScore, REVIEW_WINDOW_MS } from './domain';

/* -------------------------------------------------------------------------- */
/* Eligibility                                                                */
/* -------------------------------------------------------------------------- */

export async function findRecentInRadiusInteraction(
  customerId: string,
  vendorId: string,
): Promise<{ id: number; occurredAt: Date } | null> {
  const cutoff = new Date(Date.now() - REVIEW_WINDOW_MS);

  const [row] = await getDb()
    .select({ id: vendorInteractions.id, occurredAt: vendorInteractions.occurredAt })
    .from(vendorInteractions)
    .where(
      and(
        eq(vendorInteractions.customerId, customerId),
        eq(vendorInteractions.vendorId, vendorId),
        eq(vendorInteractions.withinRadius, true),
        sql`${vendorInteractions.occurredAt} >= ${cutoff}`,
      ),
    )
    .orderBy(desc(vendorInteractions.occurredAt))
    .limit(1);

  return row ?? null;
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                    */
/* -------------------------------------------------------------------------- */

export async function findReviewByVendorCustomer(
  vendorId: string,
  customerId: string,
): Promise<ReviewRow | null> {
  const [row] = await getDb()
    .select()
    .from(reviews)
    .where(and(eq(reviews.vendorId, vendorId), eq(reviews.customerId, customerId)))
    .limit(1);
  return row ?? null;
}

export async function upsertReview(input: {
  vendorId: string;
  customerId: string;
  sessionId?: string | null;
  rating: number;
  body?: string | null;
  status?: 'published' | 'held' | 'hidden' | 'removed';
}): Promise<ReviewRow> {
  const now = new Date();

  const [row] = await getDb()
    .insert(reviews)
    .values({
      vendorId: input.vendorId,
      customerId: input.customerId,
      sessionId: input.sessionId ?? null,
      rating: input.rating,
      body: input.body ?? null,
      status: input.status ?? 'published',
      lastPublishedAt: now,
    })
    .onConflictDoUpdate({
      target: [reviews.vendorId, reviews.customerId],
      set: {
        sessionId: input.sessionId ?? null,
        rating: input.rating,
        body: input.body ?? null,
        status: input.status ?? 'published',
        lastPublishedAt: now,
        updatedAt: now,
        editedAt: now,
        deletedAt: null,
      },
    })
    .returning();

  return row!;
}

/* -------------------------------------------------------------------------- */
/* Tags                                                                       */
/* -------------------------------------------------------------------------- */

export async function findTagIdsBySlugs(slugs: string[]): Promise<number[]> {
  if (slugs.length === 0) return [];

  const rows = await getDb()
    .select({ id: tags.id })
    .from(tags)
    .where(and(eq(tags.isActive, true), inArray(tags.slug, slugs)));

  return rows.map((row) => row.id);
}

export async function replaceReviewTags(reviewId: string, tagIds: number[]): Promise<void> {
  await getDb().delete(reviewTags).where(eq(reviewTags.reviewId, reviewId));

  if (tagIds.length === 0) return;

  await getDb()
    .insert(reviewTags)
    .values(tagIds.map((tagId) => ({ reviewId, tagId })))
    .onConflictDoNothing();
}

/* -------------------------------------------------------------------------- */
/* Aggregate                                                                  */
/* -------------------------------------------------------------------------- */

export async function recomputeAggregate(vendorId: string): Promise<void> {
  const [stats] = await getDb()
    .select({
      reviewCount: sql<number>`count(*)::int`,
      ratingSum: sql<number>`coalesce(sum(${reviews.rating}), 0)::int`,
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.vendorId, vendorId),
        eq(reviews.status, 'published'),
        isNull(reviews.deletedAt),
      ),
    );

  const reviewCount = stats?.reviewCount ?? 0;
  const ratingSum = stats?.ratingSum ?? 0;
  const rawMean = reviewCount > 0 ? ratingSum / reviewCount : 0;
  const bayesian = bayesianScore({ ratingSum, reviewCount });

  const tagRows = await getDb()
    .select({ slug: tags.slug, count: sql<number>`count(*)::int` })
    .from(reviewTags)
    .innerJoin(tags, eq(reviewTags.tagId, tags.id))
    .innerJoin(reviews, eq(reviewTags.reviewId, reviews.id))
    .where(
      and(
        eq(reviews.vendorId, vendorId),
        eq(reviews.status, 'published'),
        isNull(reviews.deletedAt),
      ),
    )
    .groupBy(tags.slug);

  const tagCounts = Object.fromEntries(tagRows.map((row) => [row.slug, row.count]));

  await getDb()
    .insert(vendorRatingAggregates)
    .values({
      vendorId,
      reviewCount,
      ratingSum,
      rawMean: reviewCount > 0 ? rawMean.toFixed(2) : null,
      bayesianScore: bayesian.toFixed(3),
      tagCounts,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: vendorRatingAggregates.vendorId,
      set: {
        reviewCount,
        ratingSum,
        rawMean: reviewCount > 0 ? rawMean.toFixed(2) : null,
        bayesianScore: bayesian.toFixed(3),
        tagCounts,
        updatedAt: new Date(),
      },
    });
}
