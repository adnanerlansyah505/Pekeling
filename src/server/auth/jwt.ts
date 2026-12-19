import { SignJWT, jwtVerify } from 'jose';
import type { UserRole } from '@/shared/types';

/**
 * Edge-safe JWT helpers. This module must not import anything from Node
 * (`fs`, `postgres`, ...) because `middleware.ts` runs on the Edge runtime.
 */

const ISSUER = 'pekeling';
const AUDIENCE = 'pekeling-web';

export interface AccessTokenClaims {
  sub: string;
  role: UserRole;
  verified: boolean;
}

function accessSecret(): Uint8Array {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET is missing or shorter than 32 characters.');
  }
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(
  claims: AccessTokenClaims,
  ttlSeconds: number,
): Promise<string> {
  return new SignJWT({ role: claims.role, verified: claims.verified })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(accessSecret());
}

/** Returns null instead of throwing when the token is invalid or expired. */
export async function verifyAccessToken(token: string): Promise<AccessTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, accessSecret(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS256'],
    });

    if (typeof payload.sub !== 'string') return null;
    const role = payload.role;
    if (role !== 'customer' && role !== 'vendor' && role !== 'admin') return null;

    return {
      sub: payload.sub,
      role,
      verified: payload.verified === true,
    };
  } catch {
    return null;
  }
}
