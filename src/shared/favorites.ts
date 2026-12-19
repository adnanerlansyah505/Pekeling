import type { PaginationMeta } from './pagination';

/** The freshness states exposed by the selling-session domain. */
export type FavoriteSessionState = 'live' | 'last_known' | 'inactive' | 'closed' | null;

/**
 * A vendor saved by a customer. This shape is deliberately smaller than the
 * map `Vendor`: the favorites screen only needs the information shown on a
 * card, and keeping it separate avoids sending menus/reviews to the client.
 */
export interface FavoriteVendor {
  slug: string;
  name: string;
  categoryLabel: string;
  categoryGroup: string | null;
  icon: 'food' | 'drink';
  rating: number;
  reviewCount: number;
  area: string;
  sessionState: FavoriteSessionState;
  online: boolean;
  ageSeconds: number;
  closesAt: string | null;
  favoritedAt: string;
}

export interface FavoriteListResult {
  favorites: FavoriteVendor[];
  pagination: PaginationMeta;
  fetchedAt: string;
}

/** Default number of favorite cards per page. */
export const FAVORITES_PAGE_SIZE = 6;
