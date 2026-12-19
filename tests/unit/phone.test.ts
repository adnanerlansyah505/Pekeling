import { describe, expect, it } from 'vitest';
import { formatPhone, normalizePhone, phoneSuffix, toNationalPhone } from '@/shared/phone';

describe('normalizePhone', () => {
  it.each([
    ['81234567890', '+6281234567890'],
    ['081234567890', '+6281234567890'],
    ['6281234567890', '+6281234567890'],
    ['+62 812-3456-7890', '+6281234567890'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(['', '123', '0212345', '9123456789', '+15551234567'])(
    'rejects %s',
    (input) => {
      expect(normalizePhone(input)).toBeNull();
    },
  );
});

describe('formatPhone', () => {
  it('groups an E.164 number for display', () => {
    expect(formatPhone('+6281234567890')).toBe('+62 812-3456-7890');
  });

  it('returns non-Indonesian numbers unchanged', () => {
    expect(formatPhone('+15551234567')).toBe('+15551234567');
  });
});

describe('toNationalPhone', () => {
  it.each([
    ['+6281234567890', '81234567890'],
    ['6281234567890', '81234567890'],
    ['081234567890', '81234567890'],
    ['81234567890', '81234567890'],
  ])('strips the country prefix from %s', (input, expected) => {
    expect(toNationalPhone(input)).toBe(expected);
  });
});

describe('phoneSuffix', () => {
  it('returns the last four digits', () => {
    expect(phoneSuffix('+6281234567890')).toBe('7890');
  });
});
