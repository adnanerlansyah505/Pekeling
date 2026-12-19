import { describe, expect, it } from 'vitest';
import {
  aggregateVisible,
  bayesianScore,
  canPublishAgain,
  isWithinReviewWindow,
  normalizeTagSlugs,
  REVIEW_COOLDOWN_MS,
  REVIEW_WINDOW_MS,
} from '@/server/modules/reviews/domain';

describe('isWithinReviewWindow', () => {
  const now = new Date('2026-01-02T12:00:00.000Z');

  it('accepts a recent interaction', () => {
    expect(isWithinReviewWindow(new Date(now.getTime() - 60 * 60 * 1000), now)).toBe(true);
  });

  it('rejects an interaction older than 24 hours', () => {
    expect(isWithinReviewWindow(new Date(now.getTime() - REVIEW_WINDOW_MS - 1), now)).toBe(false);
  });

  it('rejects a future interaction', () => {
    expect(isWithinReviewWindow(new Date(now.getTime() + 1000), now)).toBe(false);
  });
});

describe('canPublishAgain', () => {
  const now = new Date('2026-01-31T12:00:00.000Z');

  it('allows a first review', () => {
    expect(canPublishAgain(null, now)).toBe(true);
  });

  it('rejects a review within the 30 day cooldown', () => {
    expect(canPublishAgain(new Date(now.getTime() - REVIEW_COOLDOWN_MS + 1), now)).toBe(false);
  });

  it('allows an update after the cooldown', () => {
    expect(canPublishAgain(new Date(now.getTime() - REVIEW_COOLDOWN_MS), now)).toBe(true);
  });
});

describe('bayesianScore', () => {
  it('pulls a single five-star review toward the prior', () => {
    const score = bayesianScore({ ratingSum: 5, reviewCount: 1 });
    expect(score).toBeLessThan(5);
    expect(score).toBeGreaterThan(4.2);
  });

  it('approaches the raw mean with many reviews', () => {
    const score = bayesianScore({ ratingSum: 500, reviewCount: 100 });
    expect(score).toBeGreaterThan(4.9);
    expect(score).toBeLessThan(5);
  });

  it('returns the prior with no reviews', () => {
    expect(bayesianScore({ ratingSum: 0, reviewCount: 0 })).toBe(4.2);
  });
});

describe('aggregateVisible', () => {
  it('hides ratings below three reviews', () => {
    expect(aggregateVisible(2)).toBe(false);
    expect(aggregateVisible(3)).toBe(true);
  });
});

describe('normalizeTagSlugs', () => {
  it('de-duplicates, trims and caps at three tags', () => {
    expect(normalizeTagSlugs([' taste ', 'taste', 'value', 'portion', 'speed'])).toEqual([
      'taste',
      'value',
      'portion',
    ]);
  });
});
