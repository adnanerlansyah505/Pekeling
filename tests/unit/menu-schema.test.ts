import { describe, expect, it } from 'vitest';
import {
  createMenuItemSchema,
  reorderMenuItemsSchema,
  updateMenuItemSchema,
} from '@/shared/schemas/menu';

describe('createMenuItemSchema', () => {
  it('accepts a valid menu payload', () => {
    const result = createMenuItemSchema.parse({
      name: '  Siomay campur  ',
      description: '  Pedas sedang  ',
      price: 10000,
      isAvailableToday: true,
    });

    expect(result).toEqual({
      name: 'Siomay campur',
      description: 'Pedas sedang',
      price: 10000,
      isAvailableToday: true,
    });
  });

  it('rejects missing name and invalid price', () => {
    expect(() => createMenuItemSchema.parse({ name: '', price: 1000 })).toThrow();
    expect(() => createMenuItemSchema.parse({ name: 'Bakso', price: -1 })).toThrow();
    expect(() => createMenuItemSchema.parse({ name: 'Bakso', price: 1000.5 })).toThrow();
  });
});

describe('updateMenuItemSchema', () => {
  it('requires at least one changed field', () => {
    expect(() => updateMenuItemSchema.parse({})).toThrow();
  });

  it('accepts partial updates', () => {
    expect(updateMenuItemSchema.parse({ isAvailableToday: false })).toEqual({
      isAvailableToday: false,
    });
  });
});

describe('reorderMenuItemsSchema', () => {
  it('rejects duplicate ids', () => {
    expect(() =>
      reorderMenuItemsSchema.parse({
        itemIds: ['11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'],
      }),
    ).toThrow();
  });

  it('accepts unique ids', () => {
    expect(
      reorderMenuItemsSchema.parse({
        itemIds: ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'],
      }).itemIds,
    ).toHaveLength(2);
  });
});
