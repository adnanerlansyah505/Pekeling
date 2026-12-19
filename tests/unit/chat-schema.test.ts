import { describe, expect, it } from 'vitest';
import { sendChatMessageSchema, startChatSchema } from '@/shared/schemas/chat';

describe('chat schemas', () => {
  it('accepts a start chat payload', () => {
    expect(startChatSchema.parse({ vendorSlug: 'siomay-pak-asep' })).toEqual({
      vendorSlug: 'siomay-pak-asep',
    });
  });

  it('rejects empty messages and enforces max length', () => {
    expect(() => sendChatMessageSchema.parse({ body: '   ' })).toThrow();
    expect(() => sendChatMessageSchema.parse({ body: 'a'.repeat(1001) })).toThrow();
  });

  it('accepts templates and trims body', () => {
    expect(sendChatMessageSchema.parse({ body: '  Masih ada?  ', type: 'template' })).toEqual({
      body: 'Masih ada?',
      type: 'template',
    });
  });
});
