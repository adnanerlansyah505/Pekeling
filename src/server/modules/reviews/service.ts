import { ApiError } from '@/server/http/errors';
import type { ReviewRow } from '@/server/db/schema';
import { canPublishAgain, normalizeTagSlugs } from './domain';
import * as repo from './repository';

export interface SubmitReviewInput {
  customerId: string;
  vendorId: string;
  sessionId?: string | null;
  rating: number;
  body?: string | null;
  tags: string[];
}

/**
 * Use case: write or update a review.
 *
 * Order matters — eligibility is checked before any write, and the aggregate is
 * recomputed inside the same request so the map never shows a stale score.
 */
export async function submitReview(input: SubmitReviewInput): Promise<ReviewRow> {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    throw new ApiError('VALIDATION_ERROR', 'Rating harus antara 1 dan 5.');
  }

  const interaction = await repo.findRecentInRadiusInteraction(input.customerId, input.vendorId);

  if (!interaction) {
    throw new ApiError(
      'FORBIDDEN',
      'Ulasan hanya bisa ditulis setelah kamu berada dekat lapak dalam 24 jam terakhir.',
    );
  }

  const existing = await repo.findReviewByVendorCustomer(input.vendorId, input.customerId);

  if (existing && !canPublishAgain(existing.lastPublishedAt)) {
    throw new ApiError('RATE_LIMITED', 'Ulasan bisa diperbarui lagi setelah 30 hari.');
  }

  const tagIds = await repo.findTagIdsBySlugs(normalizeTagSlugs(input.tags));

  const review = await repo.upsertReview({
    vendorId: input.vendorId,
    customerId: input.customerId,
    sessionId: input.sessionId ?? null,
    rating: input.rating,
    body: input.body ?? null,
  });

  await repo.replaceReviewTags(review.id, tagIds);
  await repo.recomputeAggregate(input.vendorId);

  return review;
}
