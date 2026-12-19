import type { NextRequest } from 'next/server';
import { verifyAccessToken } from '@/server/auth/jwt';
import { ACCESS_COOKIE } from '@/shared/constants';
import type { UserRole } from '@/shared/types';

export interface AuthUser {
  id: string;
  role: UserRole;
  phoneVerified: boolean;
}

/**
 * Reads the caller from the access-token cookie.
 *
 * No database round-trip: the JWT is trusted for its short lifetime (15 min).
 * The trade-off is that a role change or account deletion takes effect at most
 * one access-token lifetime later. Long-lived state (sessions, password) is
 * always checked against the database.
 */
export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) return null;

  const claims = await verifyAccessToken(token);
  if (!claims) return null;

  return { id: claims.sub, role: claims.role, phoneVerified: claims.verified };
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return req.headers.get('x-real-ip') ?? 'unknown';
}
