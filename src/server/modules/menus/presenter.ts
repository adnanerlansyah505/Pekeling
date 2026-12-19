import type { MenuItemRow } from '@/server/db/schema';
import { isMenuAvailableToday } from '@/shared/format';
import { formatRupiah } from '@/shared/money';
import type { MenuItemDto } from '@/shared/menu';

export type { MenuItemDto };

export function toMenuItemDto(row: MenuItemRow, now: Date = new Date()): MenuItemDto {
  const price = Number(row.price);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number.isFinite(price) ? Math.round(price) : 0,
    priceLabel: formatRupiah(row.price),
    isAvailableToday: isMenuAvailableToday(
      { isAvailableToday: row.isAvailableToday, availabilityDate: row.availabilityDate },
      now,
    ),
    sortOrder: row.sortOrder,
  };
}

export function toMenuItemDtos(rows: MenuItemRow[], now: Date = new Date()): MenuItemDto[] {
  return rows.map((row) => toMenuItemDto(row, now));
}
