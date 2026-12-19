import { and, asc, eq, inArray, max, sql } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { menuItems, type MenuItemRow } from '@/server/db/schema';

export async function listMenuItemsByVendor(vendorId: string): Promise<MenuItemRow[]> {
  return getDb()
    .select()
    .from(menuItems)
    .where(eq(menuItems.vendorId, vendorId))
    .orderBy(asc(menuItems.sortOrder), asc(menuItems.name), asc(menuItems.createdAt));
}

export async function getNextSortOrder(vendorId: string): Promise<number> {
  const [row] = await getDb()
    .select({ value: max(menuItems.sortOrder) })
    .from(menuItems)
    .where(eq(menuItems.vendorId, vendorId));

  return (row?.value ?? -1) + 1;
}

export async function createMenuItem(input: {
  vendorId: string;
  name: string;
  description: string | null;
  price: string;
  isAvailableToday: boolean;
  availabilityDate: string | null;
  sortOrder: number;
}): Promise<MenuItemRow> {
  const [row] = await getDb()
    .insert(menuItems)
    .values({
      vendorId: input.vendorId,
      name: input.name,
      description: input.description,
      price: input.price,
      isAvailableToday: input.isAvailableToday,
      availabilityDate: input.availabilityDate,
      sortOrder: input.sortOrder,
      updatedAt: new Date(),
    })
    .returning();

  return row!;
}

export async function updateMenuItem(
  vendorId: string,
  itemId: string,
  values: Partial<{
    name: string;
    description: string | null;
    price: string;
    isAvailableToday: boolean;
    availabilityDate: string | null;
    sortOrder: number;
    updatedAt: Date;
  }>,
): Promise<MenuItemRow | null> {
  const [row] = await getDb()
    .update(menuItems)
    .set(values)
    .where(and(eq(menuItems.id, itemId), eq(menuItems.vendorId, vendorId)))
    .returning();

  return row ?? null;
}

export async function deleteMenuItem(vendorId: string, itemId: string): Promise<boolean> {
  const rows = await getDb()
    .delete(menuItems)
    .where(and(eq(menuItems.id, itemId), eq(menuItems.vendorId, vendorId)))
    .returning({ id: menuItems.id });

  return rows.length > 0;
}

export async function listMenuItemIds(vendorId: string): Promise<string[]> {
  const rows = await getDb()
    .select({ id: menuItems.id })
    .from(menuItems)
    .where(eq(menuItems.vendorId, vendorId))
    .orderBy(asc(menuItems.sortOrder), asc(menuItems.name), asc(menuItems.createdAt));
  return rows.map((row) => row.id);
}

export async function reorderMenuItems(vendorId: string, orderedIds: string[]): Promise<void> {
  await getDb().transaction(async (tx) => {
    for (const [index, id] of orderedIds.entries()) {
      await tx
        .update(menuItems)
        .set({ sortOrder: index, updatedAt: new Date() })
        .where(and(eq(menuItems.id, id), eq(menuItems.vendorId, vendorId)));
    }
  });
}

export async function compactSortOrder(vendorId: string): Promise<void> {
  const ids = await listMenuItemIds(vendorId);
  if (ids.length === 0) return;
  await reorderMenuItems(vendorId, ids);
}

/** Guard used before reorder to ensure the submitted IDs belong to this vendor. */
export async function countOwnedMenuItems(vendorId: string, itemIds: string[]): Promise<number> {
  if (itemIds.length === 0) return 0;
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(menuItems)
    .where(and(eq(menuItems.vendorId, vendorId), inArray(menuItems.id, itemIds)));
  return row?.total ?? 0;
}
