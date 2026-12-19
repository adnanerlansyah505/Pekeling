import { z } from 'zod';

/** Vendor slugs are stable public identifiers (see `/pedagang/[slug]`). */
export const favoriteVendorSlugSchema = z.string().trim().min(1).max(160);

export const favoriteVendorBodySchema = z.object({
  vendorSlug: favoriteVendorSlugSchema,
});

export type FavoriteVendorBody = z.infer<typeof favoriteVendorBodySchema>;
