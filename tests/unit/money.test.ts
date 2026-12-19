import { describe, expect, it } from 'vitest';
import { formatRupiah } from '@/shared/money';

describe('formatRupiah', () => {
  it('formats whole rupiah without decimals', () => {
    expect(formatRupiah(10000)).toBe('Rp10.000');
    expect(formatRupiah('12000.00')).toBe('Rp12.000');
  });

  it('keeps sen when present', () => {
    expect(formatRupiah('10000.50')).toBe('Rp10.000,50');
  });

  it('handles zero and invalid input', () => {
    expect(formatRupiah(0)).toBe('Rp0');
    expect(formatRupiah('not-a-number')).toBe('Rp0');
  });
});
