import { describe, expect, it } from 'vitest';
import { isValidWibDate, shiftWibDate, todayWib, wibDayBounds } from '@/shared/format';

describe('sales date helpers', () => {
  it('validates WIB calendar dates', () => {
    expect(isValidWibDate('2026-12-12')).toBe(true);
    expect(isValidWibDate('2026-02-29')).toBe(false);
    expect(isValidWibDate('2026-13-01')).toBe(false);
    expect(isValidWibDate('2026-2-1')).toBe(false);
    expect(isValidWibDate('not-a-date')).toBe(false);
  });

  it('shifts dates across month boundaries', () => {
    expect(shiftWibDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftWibDate('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('builds WIB day bounds as UTC instants', () => {
    const { start, end } = wibDayBounds('2026-12-12');
    expect(start.toISOString()).toBe('2026-12-11T17:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-12T17:00:00.000Z');
  });

  it('computes today in WIB from a UTC instant', () => {
    expect(todayWib(new Date('2026-12-11T17:00:00.000Z'))).toBe('2026-12-12');
  });
});
