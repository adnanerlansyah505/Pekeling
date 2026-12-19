import { z } from 'zod';

const menuNameSchema = z
  .string()
  .trim()
  .min(1, 'Nama menu wajib diisi.')
  .max(80, 'Nama menu maksimal 80 karakter.');

const menuDescriptionSchema = z
  .string()
  .trim()
  .max(240, 'Deskripsi maksimal 240 karakter.')
  .optional();

const menuPriceSchema = z.coerce
  .number({ invalid_type_error: 'Harga harus berupa angka.' })
  .int('Harga harus berupa bilangan bulat rupiah.')
  .min(0, 'Harga tidak boleh negatif.')
  .max(100_000_000, 'Harga terlalu besar.');

export const createMenuItemSchema = z.object({
  name: menuNameSchema,
  description: menuDescriptionSchema,
  price: menuPriceSchema,
  isAvailableToday: z.boolean().optional().default(true),
});

export const updateMenuItemSchema = z
  .object({
    name: menuNameSchema.optional(),
    description: menuDescriptionSchema,
    price: menuPriceSchema.optional(),
    isAvailableToday: z.boolean().optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Tidak ada perubahan yang dikirim.',
  });

export const reorderMenuItemsSchema = z.object({
  itemIds: z
    .array(z.string().uuid('ID menu tidak valid.'))
    .min(1, 'Daftar menu tidak boleh kosong.')
    .max(100, 'Terlalu banyak item menu.')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Daftar menu mengandung ID duplikat.',
    }),
});

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type ReorderMenuItemsInput = z.infer<typeof reorderMenuItemsSchema>;
