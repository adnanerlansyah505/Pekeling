import { describe, expect, it } from 'vitest';
import { isMenuAvailableToday, todayWib } from '@/shared/format';

describe('todayWib', () => {
  it('formats a date in Asia/Jakarta calendar day', () => {
    // 2026-05-13 17:00:00Z is 2026-05-14 00:00:00+07:00 in Jakarta.
    expect(todayWib(new Date('2026-05-13T17:00:00.000Z'))).toBe('2026-05-14');
  });
});

describe('isMenuAvailableToday', () => {
  it('treats menus without an availability date as available', () => {
    expect(isMenuAvailableToday({ isAvailableToday: false, availabilityDate: null })).toBe(true);
  });

  it('keeps a same-day unavailable choice', () => {
    const now = new Date('2026-05-13T03:00:00.000Z'); // 2026-05-13 in WIB
    expect(
      isMenuAvailableToday({ isAvailableToday: false, availabilityDate: '2026-05-13' }, now),
    ).toBe(false);
  });

  it('resets availability on the next WIB day', () => {
    const now = new Date('2026-05-13T17:00:00.000Z'); // 2026-05-14 in WIB
    expect(
      isMenuAvailableToday({ isAvailableToday: false, availabilityDate: '2026-05-13' }, now),
    ).toBe(true);
  });
});
