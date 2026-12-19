import { describe, expect, it } from 'vitest';
import { createSalesEntrySchema, salesDateSchema } from '@/shared/schemas/sales';

describe('createSalesEntrySchema', () => {
  it('accepts a valid sales payload', () => {
    const result = createSalesEntrySchema.parse({
      amount: 10000,
      quantity: 2,
      note: '  Siomay campur  ',
      clientUuid: '11111111-1111-4111-8111-111111111111',
    });

    expect(result).toEqual({
      amount: 10000,
      quantity: 2,
      note: 'Siomay campur',
      clientUuid: '11111111-1111-4111-8111-111111111111',
    });
  });

  it('defaults quantity to 1 and normalizes empty note', () => {
    const result = createSalesEntrySchema.parse({
      amount: 5000,
      note: '   ',
      clientUuid: '11111111-1111-4111-8111-111111111111',
    });

    expect(result.quantity).toBe(1);
    expect(result.note).toBeUndefined();
  });

  it('rejects invalid amount and quantity', () => {
    expect(() =>
      createSalesEntrySchema.parse({
        amount: 0,
        quantity: 1,
        clientUuid: '11111111-1111-4111-8111-111111111111',
      }),
    ).toThrow();
    expect(() =>
      createSalesEntrySchema.parse({
        amount: 1000,
        quantity: -1,
        clientUuid: '11111111-1111-4111-8111-111111111111',
      }),
    ).toThrow();
  });
});

describe('salesDateSchema', () => {
  it('accepts valid calendar dates and rejects invalid ones', () => {
    expect(salesDateSchema.parse('2026-12-12')).toBe('2026-12-12');
    expect(() => salesDateSchema.parse('2026-02-31')).toThrow();
  });
});
