/**
 * Review rules (PRD F9).
 *
 * A review is only allowed after a real, in-radius interaction in the last
 * 24 hours. The vendor's public score uses a Bayesian average so a vendor with
 * one five-star review cannot outrank a vendor with hundreds of good reviews.
 */

/** Proof of presence expires after 24 hours. */
export const REVIEW_WINDOW_MS = 24 * 60 * 60 * 1000;

/** A review can be updated at most once per 30 days. */
export const REVIEW_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

/** Below this many reviews the rating is hidden in the UI. */
export const MIN_REVIEWS_FOR_RATING = 3;

export const MAX_REVIEW_TAGS = 3;

/** Neutral prior: 4.2 stars carried by 5 virtual reviews. */
export const BAYESIAN_PRIOR_MEAN = 4.2;
export const BAYESIAN_PRIOR_WEIGHT = 5;

export function isWithinReviewWindow(occurredAt: Date, now: Date = new Date()): boolean {
  const age = now.getTime() - occurredAt.getTime();
  return age >= 0 && age <= REVIEW_WINDOW_MS;
}

export function canPublishAgain(lastPublishedAt: Date | null, now: Date = new Date()): boolean {
  if (!lastPublishedAt) return true;
  return now.getTime() - lastPublishedAt.getTime() >= REVIEW_COOLDOWN_MS;
}

export function bayesianScore(input: {
  ratingSum: number;
  reviewCount: number;
}): number {
  const { ratingSum, reviewCount } = input;
  return (
    (BAYESIAN_PRIOR_WEIGHT * BAYESIAN_PRIOR_MEAN + ratingSum) /
    (BAYESIAN_PRIOR_WEIGHT + reviewCount)
  );
}

export function aggregateVisible(reviewCount: number): boolean {
  return reviewCount >= MIN_REVIEWS_FOR_RATING;
}

/** De-duplicates and caps the tag list before it reaches the junction table. */
export function normalizeTagSlugs(tags: string[]): string[] {
  return Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean))).slice(
    0,
    MAX_REVIEW_TAGS,
  );
}
