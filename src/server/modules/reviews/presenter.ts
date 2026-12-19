import type { ReviewRow } from '@/server/db/schema';
import type { VendorReview } from '@/lib/demo-vendors';
import { anonymizeName, relativeDateId } from '@/shared/format';

/** Maps a review row to the presentational shape used by the vendor page. */
export function toVendorReview(row: ReviewRow, authorName: string): VendorReview {
  return {
    id: row.id,
    author: anonymizeName(authorName),
    rating: row.rating,
    text: row.body ?? '',
    date: relativeDateId(row.createdAt),
  };
}
