import type { NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_TOKEN_TTL_SECONDS,
} from '@/shared/constants';
import { safeRedirectPath } from '@/shared/redirect';

export { safeRedirectPath };

function baseCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

export function setAuthCookies(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken: string },
): NextResponse {
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookieOptions(ACCESS_TOKEN_TTL_SECONDS),
  });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookieOptions(REFRESH_TOKEN_TTL_SECONDS),
  });
  return response;
}

export function setAccessCookie(response: NextResponse, accessToken: string): NextResponse {
  response.cookies.set(ACCESS_COOKIE, accessToken, {
    ...baseCookieOptions(ACCESS_TOKEN_TTL_SECONDS),
  });
  return response;
}

export function clearAuthCookies(response: NextResponse): NextResponse {
  response.cookies.set(ACCESS_COOKIE, '', { ...baseCookieOptions(0) });
  response.cookies.set(REFRESH_COOKIE, '', { ...baseCookieOptions(0) });
  return response;
}
