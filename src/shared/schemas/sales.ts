import { z } from 'zod';

const wibDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export function isValidWibDate(value: string): boolean {
  if (!wibDatePattern.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const salesDateSchema = z
  .string()
  .regex(wibDatePattern, 'Tanggal tidak valid.')
  .refine(isValidWibDate, 'Tanggal tidak valid.');

const salesNoteSchema = z
  .string()
  .trim()
  .max(240, 'Catatan maksimal 240 karakter.')
  .optional()
  .transform((value) => (value === '' ? undefined : value));

export const createSalesEntrySchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Nominal harus berupa angka.' })
    .int('Nominal harus berupa bilangan bulat rupiah.')
    .positive('Nominal penjualan harus lebih dari 0.')
    .max(100_000_000, 'Nominal terlalu besar.'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Jumlah porsi harus berupa angka.' })
    .int('Jumlah porsi harus berupa bilangan bulat.')
    .min(0, 'Jumlah porsi tidak boleh negatif.')
    .max(10_000, 'Jumlah porsi terlalu besar.')
    .optional()
    .default(1),
  note: salesNoteSchema,
  clientUuid: z.string().uuid('ID pencatatan tidak valid.'),
});

export const salesDayQuerySchema = z.object({
  date: salesDateSchema.optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export const salesExportQuerySchema = z.object({
  date: salesDateSchema.optional(),
});

export type CreateSalesEntryInput = z.infer<typeof createSalesEntrySchema>;
