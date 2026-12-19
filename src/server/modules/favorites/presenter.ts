import type { FavoriteVendor } from '@/shared/favorites';
import { formatCloseTimeWib } from '@/shared/format';
import type { SessionSummary } from '@/server/modules/selling-sessions/repository';
import type { FavoriteVendorRow } from './repository';

export function toFavoriteVendor(
  row: FavoriteVendorRow,
  session: SessionSummary | null,
): FavoriteVendor {
  const reviewCount = row.reviewCount ?? 0;
  // Match the public vendor presenter: ratings stay hidden below three reviews.
  const rating = reviewCount >= 3 && row.rawMean !== null ? Number(row.rawMean) : 0;
  const state = session?.state ?? null;

  return {
    slug: row.slug,
    name: row.name,
    categoryLabel: row.categoryName ?? 'Lainnya',
    categoryGroup: row.categoryGroup,
    icon: row.categoryGroup === 'Minuman' ? 'drink' : 'food',
    rating,
    reviewCount,
    area: session?.landmark ?? row.fixedSpot ?? row.operatingArea ?? 'Lokasi belum diperbarui',
    sessionState: state,
    online: state === 'live',
    ageSeconds: session?.ageSeconds ?? 0,
    closesAt: session?.expectedCloseAt ? formatCloseTimeWib(session.expectedCloseAt) : null,
    favoritedAt: row.favoritedAt.toISOString(),
  };
}
