import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/**
 * Opaque tokens for refresh sessions and OTP codes.
 *
 * Only the hash is persisted. If the database leaks, the refresh tokens in
 * users' cookies and the OTPs in flight are useless to an attacker.
 */

const TOKEN_BYTES = 32;

function pepper(): string {
  const value = process.env.JWT_REFRESH_PEPPER;
  if (!value || value.length < 32) {
    throw new Error('JWT_REFRESH_PEPPER is missing or shorter than 32 characters.');
  }
  return value;
}

export function generateOpaqueToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

export function hashOpaqueToken(token: string): string {
  return createHash('sha256').update(`${token}${pepper()}`).digest('hex');
}

/** Cryptographically secure numeric OTP, zero-padded to `length`. */
export function generateOtpCode(length: number): string {
  let code = '';
  for (let index = 0; index < length; index += 1) {
    code += randomInt(0, 10).toString();
  }
  return code;
}

/** OTPs are hashed with the same pepper as opaque tokens, namespaced by "otp:". */
export function hashOtpCode(code: string): string {
  return hashOpaqueToken(`otp:${code}`);
}

/** Constant-time comparison of two hex digests. */
export function digestsEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a, 'hex');
  const bufferB = Buffer.from(b, 'hex');
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

export function addSeconds(date: Date, seconds: number): Date {
  return new Date(date.getTime() + seconds * 1000);
}
