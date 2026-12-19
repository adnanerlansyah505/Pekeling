import { describe, expect, it } from 'vitest';
import { formatCloseTimeWib } from '@/shared/format';

describe('formatCloseTimeWib', () => {
  it('formats same-day afternoon close time', () => {
    const now = new Date('2026-01-01T08:00:00Z'); // 15:00 WIB
    const closeAt = new Date('2026-01-01T10:00:00Z'); // 17:00 WIB
    expect(formatCloseTimeWib(closeAt, now)).toBe('hari ini, pukul 17:00 WIB (sore)');
  });

  it('formats next-day early morning close time clearly', () => {
    const now = new Date('2026-01-01T10:00:00Z'); // 17:00 WIB
    const closeAt = new Date('2026-01-01T19:21:00Z'); // 02:21 WIB next day
    expect(formatCloseTimeWib(closeAt, now)).toBe('besok, pukul 02:21 WIB (dini hari)');
  });

  it('formats morning, noon, and night periods', () => {
    const now = new Date('2026-01-01T00:00:00Z'); // 07:00 WIB
    expect(formatCloseTimeWib(new Date('2026-01-01T01:00:00Z'), now)).toBe('hari ini, pukul 08:00 WIB (pagi)');
    expect(formatCloseTimeWib(new Date('2026-01-01T05:00:00Z'), now)).toBe('hari ini, pukul 12:00 WIB (siang)');
    expect(formatCloseTimeWib(new Date('2026-01-01T13:00:00Z'), now)).toBe('hari ini, pukul 20:00 WIB (malam)');
  });

  it('formats midnight as malam', () => {
    const now = new Date('2026-01-01T10:00:00Z'); // 17:00 WIB
    const closeAt = new Date('2026-01-01T17:00:00Z'); // 00:00 WIB next day
    expect(formatCloseTimeWib(closeAt, now)).toBe('besok, pukul 00:00 WIB (malam)');
  });
});
