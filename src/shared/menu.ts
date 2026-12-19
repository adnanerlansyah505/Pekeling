export interface MenuItemDto {
  id: string;
  name: string;
  description: string | null;
  /** Integer Rupiah amount used by the edit form. */
  price: number;
  priceLabel: string;
  /** Effective availability for today (resets automatically on the next WIB day). */
  isAvailableToday: boolean;
  sortOrder: number;
}
