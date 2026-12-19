import { z } from 'zod';

const uuid = z.string().uuid('ID tidak valid.');

export const startChatSchema = z.object({
  vendorSlug: z.string().trim().min(1, 'Vendor wajib dipilih.').max(120),
});

export const sendChatMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Pesan tidak boleh kosong.')
    .max(1000, 'Pesan maksimal 1000 karakter.'),
  type: z.enum(['text', 'template']).default('text'),
  clientMessageId: z.string().uuid('ID pesan tidak valid.').optional(),
});

export const chatInboxQuerySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export const chatMessagesQuerySchema = z.object({
  after: z.string().datetime().optional(),
  limit: z.string().optional(),
});

export const chatConversationIdSchema = z.object({
  conversationId: uuid,
});

export type StartChatInput = z.infer<typeof startChatSchema>;
export type SendChatMessageInput = z.infer<typeof sendChatMessageSchema>;
