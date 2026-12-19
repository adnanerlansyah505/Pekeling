import { ApiError } from '@/server/http/errors';
import { todayWib } from '@/shared/format';
import type { CreateMenuItemInput, UpdateMenuItemInput } from '@/shared/schemas/menu';
import { findVendorByUserId } from '@/server/modules/vendors/repository';
import type { VendorProfileView } from '@/server/modules/vendors/repository';
import { toMenuItemDto, toMenuItemDtos, type MenuItemDto } from './presenter';
import * as repo from './repository';

export interface VendorMenuContext {
  vendor: VendorProfileView;
  items: MenuItemDto[];
}

async function requireVendorProfile(userId: string): Promise<VendorProfileView> {
  const vendor = await findVendorByUserId(userId);
  if (!vendor) {
    throw new ApiError('NOT_FOUND', 'Profil usaha belum ditemukan. Lengkapi pendaftaran usaha dulu.');
  }
  return vendor;
}

function normalizePrice(price: number): string {
  return price.toFixed(2);
}

function normalizeDescription(description: string | undefined): string | null {
  const value = description?.trim();
  return value ? value : null;
}

export async function getVendorMenuContext(userId: string): Promise<VendorMenuContext> {
  const vendor = await requireVendorProfile(userId);
  const rows = await repo.listMenuItemsByVendor(vendor.vendorId);
  return { vendor, items: toMenuItemDtos(rows) };
}

export async function getVendorMenuContextOrNull(userId: string): Promise<VendorMenuContext | null> {
  const vendor = await findVendorByUserId(userId);
  if (!vendor) return null;
  const rows = await repo.listMenuItemsByVendor(vendor.vendorId);
  return { vendor, items: toMenuItemDtos(rows) };
}

export async function listMyMenuItems(userId: string): Promise<MenuItemDto[]> {
  const { items } = await getVendorMenuContext(userId);
  return items;
}

export async function createMyMenuItem(
  userId: string,
  input: CreateMenuItemInput,
): Promise<MenuItemDto> {
  const vendor = await requireVendorProfile(userId);
  const sortOrder = await repo.getNextSortOrder(vendor.vendorId);
  const availabilityDate = todayWib();
  const row = await repo.createMenuItem({
    vendorId: vendor.vendorId,
    name: input.name.trim(),
    description: normalizeDescription(input.description),
    price: normalizePrice(input.price),
    isAvailableToday: input.isAvailableToday ?? true,
    availabilityDate,
    sortOrder,
  });

  return toMenuItemDto(row);
}

export async function updateMyMenuItem(
  userId: string,
  itemId: string,
  input: UpdateMenuItemInput,
): Promise<MenuItemDto> {
  const vendor = await requireVendorProfile(userId);

  const values: Parameters<typeof repo.updateMenuItem>[2] = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) values.name = input.name.trim();
  if (input.description !== undefined) values.description = normalizeDescription(input.description);
  if (input.price !== undefined) values.price = normalizePrice(input.price);
  if (input.isAvailableToday !== undefined) {
    values.isAvailableToday = input.isAvailableToday;
    values.availabilityDate = todayWib();
  }

  const row = await repo.updateMenuItem(vendor.vendorId, itemId, values);
  if (!row) {
    throw new ApiError('NOT_FOUND', 'Menu tidak ditemukan.');
  }

  return toMenuItemDto(row);
}

export async function deleteMyMenuItem(userId: string, itemId: string): Promise<void> {
  const vendor = await requireVendorProfile(userId);
  const deleted = await repo.deleteMenuItem(vendor.vendorId, itemId);
  if (!deleted) {
    throw new ApiError('NOT_FOUND', 'Menu tidak ditemukan.');
  }
  await repo.compactSortOrder(vendor.vendorId);
}

export async function reorderMyMenuItems(userId: string, itemIds: string[]): Promise<MenuItemDto[]> {
  const vendor = await requireVendorProfile(userId);
  const existingIds = await repo.listMenuItemIds(vendor.vendorId);

  if (existingIds.length !== itemIds.length) {
    throw new ApiError('BAD_REQUEST', 'Daftar menu tidak lengkap. Muat ulang halaman lalu coba lagi.');
  }

  const existingSet = new Set(existingIds);
  const uniqueIds = new Set(itemIds);
  if (uniqueIds.size !== itemIds.length || itemIds.some((id) => !existingSet.has(id))) {
    throw new ApiError('BAD_REQUEST', 'Daftar menu tidak valid. Muat ulang halaman lalu coba lagi.');
  }

  await repo.reorderMenuItems(vendor.vendorId, itemIds);
  const rows = await repo.listMenuItemsByVendor(vendor.vendorId);
  return toMenuItemDtos(rows);
}

export async function getMyVendorContext(userId: string): Promise<VendorProfileView> {
  return requireVendorProfile(userId);
}
