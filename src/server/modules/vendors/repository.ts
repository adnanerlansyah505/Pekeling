import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { getDb } from '@/server/db/client';
import {
  categories,
  menuItems,
  reviews,
  users,
  vendorProfiles,
  vendorRatingAggregates,
  type MenuItemRow,
} from '@/server/db/schema';

const parentCategory = alias(categories, 'parent_category');

/* -------------------------------------------------------------------------- */
/* Read models                                                                */
/* -------------------------------------------------------------------------- */

export interface VendorProfileView {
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
  reviewCount: number | null;
  rawMean: string | null;
  distanceMeters?: number;
  phone: string | null;
}

export interface ReviewView {
  id: string;
  rating: number;
  body: string | null;
  createdAt: Date;
  authorName: string;
}

/* -------------------------------------------------------------------------- */
/* Queries                                                                    */
/* -------------------------------------------------------------------------- */

const profileSelect = {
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
  reviewCount: vendorRatingAggregates.reviewCount,
  rawMean: vendorRatingAggregates.rawMean,
  phone: users.phone,
};

export async function findVendorBySlug(slug: string): Promise<VendorProfileView | null> {
  const [row] = await getDb()
    .select(profileSelect)
    .from(vendorProfiles)
    .innerJoin(users, eq(vendorProfiles.userId, users.id))
    .leftJoin(categories, eq(vendorProfiles.categoryId, categories.id))
    .leftJoin(parentCategory, eq(categories.parentId, parentCategory.id))
    .leftJoin(vendorRatingAggregates, eq(vendorRatingAggregates.vendorId, vendorProfiles.id))
    .where(
      and(
        eq(vendorProfiles.slug, slug),
        eq(vendorProfiles.status, 'approved'),
        isNull(vendorProfiles.deletedAt),
      ),
    )
    .limit(1);

  return row ?? null;
}

export async function findVendorById(vendorId: string): Promise<VendorProfileView | null> {
  const [row] = await getDb()
    .select(profileSelect)
    .from(vendorProfiles)
    .innerJoin(users, eq(vendorProfiles.userId, users.id))
    .leftJoin(categories, eq(vendorProfiles.categoryId, categories.id))
    .leftJoin(parentCategory, eq(categories.parentId, parentCategory.id))
    .leftJoin(vendorRatingAggregates, eq(vendorRatingAggregates.vendorId, vendorProfiles.id))
    .where(and(eq(vendorProfiles.id, vendorId), isNull(vendorProfiles.deletedAt)))
    .limit(1);

  return row ?? null;
}

/** Vendor context for the logged-in vendor, including pending/suspended profiles. */
export async function findVendorByUserId(userId: string): Promise<VendorProfileView | null> {
  const [row] = await getDb()
    .select(profileSelect)
    .from(vendorProfiles)
    .innerJoin(users, eq(vendorProfiles.userId, users.id))
    .leftJoin(categories, eq(vendorProfiles.categoryId, categories.id))
    .leftJoin(parentCategory, eq(categories.parentId, parentCategory.id))
    .leftJoin(vendorRatingAggregates, eq(vendorRatingAggregates.vendorId, vendorProfiles.id))
    .where(and(eq(vendorProfiles.userId, userId), isNull(vendorProfiles.deletedAt)))
    .limit(1);

  return row ?? null;
}

/** Menu items grouped by vendor, ordered by `sort_order`. */
export async function listMenuItems(
  vendorIds: string[],
): Promise<Map<string, MenuItemRow[]>> {
  const grouped = new Map<string, MenuItemRow[]>();
  if (vendorIds.length === 0) return grouped;

  const rows = await getDb()
    .select()
    .from(menuItems)
    .where(inArray(menuItems.vendorId, vendorIds))
    .orderBy(asc(menuItems.sortOrder), asc(menuItems.name));

  for (const row of rows) {
    const bucket = grouped.get(row.vendorId) ?? [];
    bucket.push(row);
    grouped.set(row.vendorId, bucket);
  }

  return grouped;
}

/** Newest published reviews with the author's display name. */
export async function listPublishedReviews(
  vendorId: string,
  limit = 5,
): Promise<ReviewView[]> {
  return getDb()
    .select({
      id: reviews.id,
      rating: reviews.rating,
      body: reviews.body,
      createdAt: reviews.createdAt,
      authorName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.customerId, users.id))
    .where(
      and(
        eq(reviews.vendorId, vendorId),
        eq(reviews.status, 'published'),
        isNull(reviews.deletedAt),
      ),
    )
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}
