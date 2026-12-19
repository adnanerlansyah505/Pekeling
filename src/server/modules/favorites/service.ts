import { ApiError } from '@/server/http/errors';
import { findLatestSessionsByVendorIds } from '@/server/modules/selling-sessions/repository';
import { findVendorBySlug } from '@/server/modules/vendors/repository';
import type { FavoriteVendor } from '@/shared/favorites';
import { FAVORITES_PAGE_SIZE } from '@/shared/favorites';
import {
  buildPageHref,
  paginationMeta,
  type PaginationMeta,
} from '@/shared/pagination';
import { toFavoriteVendor } from './presenter';
import * as repo from './repository';

export interface FavoriteListPage {
  favorites: FavoriteVendor[];
  pagination: PaginationMeta;
}

export async function listFavoriteVendors(
  customerId: string,
  input: { page: number; pageSize?: number },
): Promise<FavoriteListPage> {
  const pageSize = input.pageSize ?? FAVORITES_PAGE_SIZE;
  const totalItems = await repo.countFavorites(customerId);
  const pagination = paginationMeta(totalItems, input.page, pageSize);

  if (pagination.totalItems === 0) {
    return { favorites: [], pagination };
  }

  const rows = await repo.listFavoriteRows(customerId, {
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize,
  });
  const sessions = await findLatestSessionsByVendorIds(rows.map((row) => row.vendorId));

  return {
    favorites: rows.map((row) => toFavoriteVendor(row, sessions.get(row.vendorId) ?? null)),
    pagination,
  };
}

/** Used by `/cari` to hydrate hearts without an extra browser round-trip. */
export async function listFavoriteSlugs(customerId: string): Promise<string[]> {
  return repo.listFavoriteSlugs(customerId);
}

export async function isFavoriteBySlug(customerId: string, vendorSlug: string): Promise<boolean> {
  const vendor = await findVendorBySlug(vendorSlug);
  if (!vendor) return false;
  return repo.isFavorite(customerId, vendor.vendorId);
}

export async function addFavoriteBySlug(customerId: string, vendorSlug: string): Promise<void> {
  const vendor = await findVendorBySlug(vendorSlug);
  if (!vendor) {
    throw new ApiError('NOT_FOUND', 'Pedagang tidak ditemukan.');
  }
  await repo.addFavorite(customerId, vendor.vendorId);
}

export async function removeFavoriteBySlug(customerId: string, vendorSlug: string): Promise<void> {
  const vendorId = await repo.findVendorIdBySlug(vendorSlug);
  // Removing an already-removed or stale favorite stays idempotent.
  if (!vendorId) return;
  await repo.removeFavorite(customerId, vendorId);
}

/** Canonical URL helper used by the page when a deep link is out of range. */
export function favoritePageHref(page: number, searchParams?: Record<string, string | string[]>) {
  return buildPageHref('/favorit', searchParams, page);
}
