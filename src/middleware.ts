import { NextResponse, type NextRequest } from 'next/server';
import { verifyAccessToken } from '@/server/auth/jwt';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/shared/constants';
import {
  homePathForRole,
  isAuthEntryRoute,
  isCustomerOnlyRoute,
  isPublicRoute,
  isVendorOnlyRoute,
  resolvePostLoginPath,
} from '@/shared/routes';

/**
 * Coarse session and role routing.
 *
 * - A valid access token → continue, except auth entry pages (redirect to the
 *   user's home) and vendor-only areas (redirect non-vendors to their home).
 * - No/expired access token but a refresh token → bounce through
 *   `/api/auth/refresh`, which rotates the session and redirects back.
 *   Public pages use `mode=public` so a failed refresh degrades to an anonymous
 *   public page instead of forcing a login.
 * - Neither → send protected pages to /masuk with a return path.
 *
 * Fine-grained authorisation (ownership, verification, resource access) lives
 * in the BFF, never here.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const publicRoute = isPublicRoute(pathname);
  const authEntryRoute = isAuthEntryRoute(pathname);

  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;

  if (accessToken) {
    const claims = await verifyAccessToken(accessToken);

    if (claims) {
      if (authEntryRoute) {
        const destination = resolvePostLoginPath(req.nextUrl.searchParams.get('next'), claims.role);
        return NextResponse.redirect(new URL(destination, req.url));
      }

      if (isVendorOnlyRoute(pathname) && claims.role !== 'vendor') {
        return NextResponse.redirect(new URL(homePathForRole(claims.role), req.url));
      }

      if (isCustomerOnlyRoute(pathname) && claims.role !== 'customer') {
        return NextResponse.redirect(new URL(homePathForRole(claims.role), req.url));
      }

      return NextResponse.next();
    }
  }

  if (req.cookies.get(REFRESH_COOKIE)?.value) {
    const url = new URL('/api/auth/refresh', req.url);

    if (!authEntryRoute) {
      url.searchParams.set('next', `${pathname}${search}`);
    }

    if (publicRoute) {
      url.searchParams.set('mode', 'public');
    }

    return NextResponse.redirect(url);
  }

  if (publicRoute) return NextResponse.next();

  const loginUrl = new URL('/masuk', req.url);
  loginUrl.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    /*
     * Run on everything except:
     * - API routes (they do their own auth)
     * - Next.js internals and static files (any path with a file extension)
     * - PWA files
     */
    '/((?!api|_next/static|_next/image|icons/|sw.js|manifest.webmanifest|robots.txt|.*\\..*).*)',
  ],
};
