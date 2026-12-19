import { NextResponse } from 'next/server';
import { withRoute } from '@/server/http/handler';
import { clearAuthCookies, safeRedirectPath, setAuthCookies } from '@/server/http/cookies';
import { jsonOk } from '@/server/http/response';
import { refresh } from '@/server/modules/auth/service';
import { REFRESH_COOKIE } from '@/shared/constants';
import { homePathForRole, resolvePostLoginPath } from '@/shared/routes';

export const runtime = 'nodejs';

/**
 * POST — used by the browser api-client when an API call returns 401.
 * GET  — used by middleware to re-issue cookies during a page navigation.
 */
export const POST = withRoute({}, async ({ req }) => {
  const token = req.cookies.get(REFRESH_COOKIE)?.value;

  if (!token) {
    const response = jsonOk({ user: null }, { status: 401 });
    return clearAuthCookies(response);
  }

  try {
    const result = await refresh(token);
    const response = jsonOk({ user: result.user });
    return setAuthCookies(response, result.tokens);
  } catch {
    const response = jsonOk({ user: null }, { status: 401 });
    return clearAuthCookies(response);
  }
});

export const GET = withRoute({}, async ({ req }) => {
  const nextParam = req.nextUrl.searchParams.get('next');
  const publicMode = req.nextUrl.searchParams.get('mode') === 'public';

  // Public pages must stay reachable even when a stale refresh cookie is
  // present. Protected/auth pages still fall back to the login page.
  const fallbackPath = publicMode
    ? safeRedirectPath(nextParam, '/')
    : '/masuk?reason=session_expired';

  const token = req.cookies.get(REFRESH_COOKIE)?.value;

  if (!token) {
    const response = NextResponse.redirect(new URL(fallbackPath, req.url));
    return clearAuthCookies(response);
  }

  try {
    const result = await refresh(token);
    const destination = nextParam
      ? resolvePostLoginPath(nextParam, result.user.role)
      : homePathForRole(result.user.role);
    const response = NextResponse.redirect(new URL(destination, req.url));
    return setAuthCookies(response, result.tokens);
  } catch {
    const response = NextResponse.redirect(new URL(fallbackPath, req.url));
    return clearAuthCookies(response);
  }
});
