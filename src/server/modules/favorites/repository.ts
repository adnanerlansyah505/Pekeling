import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { getDb } from '@/server/db/client';
import {
  categories,
  follows,
  vendorProfiles,
  vendorRatingAggregates,
} from '@/server/db/schema';

const parentCategory = alias(categories, 'parent_category');

export interface FavoriteVendorRow {
  vendorId: string;
  slug: string;
  name: string;
  fixedSpot: string | null;
  operatingArea: string | null;
  categoryName: string | null;
  categoryGroup: string | null;
  categoryIcon: string | null;
  reviewCount: number | null;
  rawMean: string | null;
  favoritedAt: Date;
}

const favoriteVendorSelect = {
  vendorId: vendorProfiles.id,
  slug: vendorProfiles.slug,
  name: vendorProfiles.name,
  fixedSpot: vendorProfiles.fixedSpot,
  operatingArea: vendorProfiles.operatingArea,
  categoryName: categories.name,
  categoryGroup: parentCategory.name,
  categoryIcon: categories.icon,
  reviewCount: vendorRatingAggregates.reviewCount,
  rawMean: vendorRatingAggregates.rawMean,
  favoritedAt: follows.createdAt,
};

function visibleFavoriteWhere(customerId: string) {
  return and(
    eq(follows.customerId, customerId),
    eq(vendorProfiles.status, 'approved'),
    isNull(vendorProfiles.deletedAt),
  );
}

/**
 * Favorites are stored in the existing `follows` table. A favorite is the same
 * relationship as a follow: it is used by the customer UI now and can power
 * vendor-live notifications later without a second join table.
 */
export async function isFavorite(customerId: string, vendorId: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ customerId: follows.customerId })
    .from(follows)
    .where(and(eq(follows.customerId, customerId), eq(follows.vendorId, vendorId)))
    .limit(1);
  return Boolean(row);
}

export async function addFavorite(customerId: string, vendorId: string): Promise<void> {
  await getDb().insert(follows).values({ customerId, vendorId }).onConflictDoNothing();
}

export async function removeFavorite(customerId: string, vendorId: string): Promise<void> {
  await getDb()
    .delete(follows)
    .where(and(eq(follows.customerId, customerId), eq(follows.vendorId, vendorId)));
}

export async function findVendorIdBySlug(slug: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ vendorId: vendorProfiles.id })
    .from(vendorProfiles)
    .where(eq(vendorProfiles.slug, slug))
    .limit(1);
  return row?.vendorId ?? null;
}

export async function countFavorites(customerId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(follows)
    .innerJoin(vendorProfiles, eq(follows.vendorId, vendorProfiles.id))
    .where(visibleFavoriteWhere(customerId));
  return row?.total ?? 0;
}

export async function listFavoriteRows(
  customerId: string,
  input: { limit: number; offset: number },
): Promise<FavoriteVendorRow[]> {
  return getDb()
    .select(favoriteVendorSelect)
    .from(follows)
    .innerJoin(vendorProfiles, eq(follows.vendorId, vendorProfiles.id))
    .leftJoin(categories, eq(vendorProfiles.categoryId, categories.id))
    .leftJoin(parentCategory, eq(categories.parentId, parentCategory.id))
    .leftJoin(vendorRatingAggregates, eq(vendorRatingAggregates.vendorId, vendorProfiles.id))
    .where(visibleFavoriteWhere(customerId))
    .orderBy(desc(follows.createdAt), asc(vendorProfiles.name))
    .limit(input.limit)
    .offset(input.offset);
}

/** Lightweight set for marking hearts in the public search screen. */
export async function listFavoriteSlugs(customerId: string): Promise<string[]> {
  const rows = await getDb()
    .select({ slug: vendorProfiles.slug })
    .from(follows)
    .innerJoin(vendorProfiles, eq(follows.vendorId, vendorProfiles.id))
    .where(visibleFavoriteWhere(customerId))
    .orderBy(desc(follows.createdAt));
  return rows.map((row) => row.slug);
}
