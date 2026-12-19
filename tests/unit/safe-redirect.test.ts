import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from '@/server/http/cookies';

describe('safeRedirectPath', () => {
  it('keeps internal paths', () => {
    expect(safeRedirectPath('/pengaturan')).toBe('/pengaturan');
    expect(safeRedirectPath('/beranda?tab=map')).toBe('/beranda?tab=map');
  });

  it('falls back when the value is missing', () => {
    expect(safeRedirectPath(null)).toBe('/beranda');
    expect(safeRedirectPath(undefined)).toBe('/beranda');
    expect(safeRedirectPath('')).toBe('/beranda');
  });

  it('blocks absolute URLs', () => {
    expect(safeRedirectPath('https://evil.example')).toBe('/beranda');
    expect(safeRedirectPath('//evil.example')).toBe('/beranda');
    expect(safeRedirectPath('/\\evil.example')).toBe('/beranda');
  });

  it('honours a custom fallback', () => {
    expect(safeRedirectPath('https://evil.example', '/masuk')).toBe('/masuk');
  });
});
