import { describe, expect, it } from 'vitest';
import {
  homePathForRole,
  isAuthEntryRoute,
  isCustomerOnlyRoute,
  isPublicRoute,
  isVendorOnlyRoute,
  resolvePostLoginPath,
} from '@/shared/routes';

describe('homePathForRole', () => {
  it('sends customers and vendors to the shared role-aware beranda', () => {
    expect(homePathForRole('customer')).toBe('/beranda');
    expect(homePathForRole('vendor')).toBe('/beranda');
  });

  it('sends admins to settings until an admin dashboard exists', () => {
    expect(homePathForRole('admin')).toBe('/pengaturan');
  });

  it('has a safe fallback when no role is available', () => {
    expect(homePathForRole(null)).toBe('/beranda');
    expect(homePathForRole(undefined)).toBe('/beranda');
  });
});

describe('isPublicRoute', () => {
  it('matches public pages and vendor detail prefixes', () => {
    expect(isPublicRoute('/')).toBe(true);
    expect(isPublicRoute('/cari')).toBe(true);
    expect(isPublicRoute('/masuk')).toBe(true);
    expect(isPublicRoute('/pedagang/siomay-pak-asep')).toBe(true);
  });

  it('does not match protected app pages', () => {
    expect(isPublicRoute('/beranda')).toBe(false);
    expect(isPublicRoute('/pengaturan')).toBe(false);
  });
});

describe('isAuthEntryRoute', () => {
  it('matches only the auth entry pages', () => {
    expect(isAuthEntryRoute('/masuk')).toBe(true);
    expect(isAuthEntryRoute('/daftar')).toBe(true);
  });

  it('keeps onboarding sub-pages reachable after registration', () => {
    expect(isAuthEntryRoute('/daftar/pedagang/usaha')).toBe(false);
    expect(isAuthEntryRoute('/daftar/pelanggan/selesai')).toBe(false);
  });
});

describe('isVendorOnlyRoute', () => {
  it('matches vendor-only areas', () => {
    expect(isVendorOnlyRoute('/beranda/usaha')).toBe(true);
    expect(isVendorOnlyRoute('/beranda/usaha/menu')).toBe(true);
    expect(isVendorOnlyRoute('/beranda/catatan')).toBe(true);
    expect(isVendorOnlyRoute('/beranda/jualan')).toBe(true);
  });

  it('does not mark the shared beranda or chat as vendor-only', () => {
    expect(isVendorOnlyRoute('/beranda')).toBe(false);
    expect(isVendorOnlyRoute('/beranda/chat')).toBe(false);
  });
});

describe('isCustomerOnlyRoute', () => {
  it('matches the favorites page', () => {
    expect(isCustomerOnlyRoute('/favorit')).toBe(true);
    expect(isCustomerOnlyRoute('/favorit?page=2')).toBe(false);
  });

  it('does not match other pages', () => {
    expect(isCustomerOnlyRoute('/beranda')).toBe(false);
    expect(isCustomerOnlyRoute('/cari')).toBe(false);
  });
});

describe('resolvePostLoginPath', () => {
  it('uses the role home when there is no next path', () => {
    expect(resolvePostLoginPath(null, 'customer')).toBe('/beranda');
    expect(resolvePostLoginPath(undefined, 'admin')).toBe('/pengaturan');
  });

  it('honours a safe internal next path', () => {
    expect(resolvePostLoginPath('/pengaturan', 'vendor')).toBe('/pengaturan');
    expect(resolvePostLoginPath('/cari?radius=500', 'customer')).toBe('/cari?radius=500');
  });

  it('blocks open redirects', () => {
    expect(resolvePostLoginPath('https://evil.example', 'customer')).toBe('/beranda');
    expect(resolvePostLoginPath('//evil.example', 'vendor')).toBe('/beranda');
  });

  it('avoids auth-page loops', () => {
    expect(resolvePostLoginPath('/masuk', 'vendor')).toBe('/beranda');
    expect(resolvePostLoginPath('/daftar?phone=1', 'customer')).toBe('/beranda');
  });

  it('keeps customers out of vendor-only areas', () => {
    expect(resolvePostLoginPath('/beranda/usaha', 'customer')).toBe('/beranda');
    expect(resolvePostLoginPath('/beranda/usaha', 'vendor')).toBe('/beranda/usaha');
  });

  it('keeps non-customers out of customer-only areas', () => {
    expect(resolvePostLoginPath('/favorit?page=2', 'customer')).toBe('/favorit?page=2');
    expect(resolvePostLoginPath('/favorit', 'vendor')).toBe('/beranda');
    expect(resolvePostLoginPath('/favorit', 'admin')).toBe('/pengaturan');
  });
});
