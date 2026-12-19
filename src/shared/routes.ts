import { PUBLIC_ROUTE_PREFIXES, PUBLIC_ROUTES } from './constants';
import { safeRedirectPath } from './redirect';
import type { UserRole } from './types';

/**
 * Where each role should land after authentication.
 *
 * Customers and vendors share `/beranda`, but the page renders a different
 * dashboard for each role. Admins have no dashboard yet, so they land on the
 * account page instead of a vendor screen.
 */
export const ROLE_HOME: Record<UserRole, string> = {
  customer: '/beranda',
  vendor: '/beranda',
  admin: '/pengaturan',
};

/** Auth entry pages. Their sub-routes are intentionally not included. */
const AUTH_ENTRY_ROUTES = new Set(['/masuk', '/daftar']);

/** Authenticated vendor-only areas. */
const VENDOR_ONLY_PREFIXES = ['/beranda/catatan', '/beranda/usaha', '/beranda/jualan'] as const;

/** Authenticated customer-only areas. */
const CUSTOMER_ONLY_PREFIXES = ['/favorit'] as const;

export function homePathForRole(role: UserRole | null | undefined): string {
  return role ? ROLE_HOME[role] : '/beranda';
}

export function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_ROUTES.includes(pathname as (typeof PUBLIC_ROUTES)[number])) {
    return true;
  }

  return PUBLIC_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isAuthEntryRoute(pathname: string): boolean {
  return AUTH_ENTRY_ROUTES.has(pathname);
}

export function isVendorOnlyRoute(pathname: string): boolean {
  return VENDOR_ONLY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isCustomerOnlyRoute(pathname: string): boolean {
  return CUSTOMER_ONLY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Resolve a post-login destination without allowing open redirects, auth-page
 * loops, or a customer being sent into a vendor-only area.
 */
export function resolvePostLoginPath(value: string | null | undefined, role: UserRole): string {
  const fallback = homePathForRole(role);
  const candidate = safeRedirectPath(value, fallback);
  const pathname = candidate.split('?')[0] ?? candidate;

  if (isAuthEntryRoute(pathname)) return fallback;
  if (role !== 'vendor' && isVendorOnlyRoute(pathname)) return fallback;
  if (role !== 'customer' && isCustomerOnlyRoute(pathname)) return fallback;

  return candidate;
}
