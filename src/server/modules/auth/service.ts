import { env } from '@/server/env';
import { ApiError } from '@/server/http/errors';
import { signAccessToken } from '@/server/auth/jwt';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from '@/shared/constants';
import { normalizePhone } from '@/shared/phone';
import type { PublicUser, UserRole } from '@/shared/types';
import type { OtpPurpose } from '@/server/otp/types';
import { hashPassword, verifyPassword } from './password';
import { toPublicUser } from './presenter';
import { resolveAuthProvider } from './providers';
import type { AuthProvider } from './providers/types';
import * as repo from './repository';
import {
  addSeconds,
  generateOpaqueToken,
  hashOpaqueToken,
} from './tokens';

export interface RequestMeta {
  userAgent?: string | null;
  ip?: string | null;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: PublicUser;
  tokens: SessionTokens;
}

export interface OtpDispatchResult {
  sent: boolean;
  /** Only present in development with ALLOW_DEV_OTP_PREVIEW=true. */
  devCode: string | null;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function requirePhone(raw: string): string {
  const phone = normalizePhone(raw);
  if (!phone) throw new ApiError('INVALID_PHONE');
  return phone;
}

function unsupported(message: string): ApiError {
  return new ApiError('NOT_IMPLEMENTED', message);
}

function requireProvider(): AuthProvider {
  return resolveAuthProvider();
}

async function createSession(
  user: { id: string; role: UserRole; phoneVerifiedAt: Date | null },
  meta: RequestMeta,
): Promise<SessionTokens> {
  const refreshToken = generateOpaqueToken();
  const expiresAt = addSeconds(new Date(), REFRESH_TOKEN_TTL_SECONDS);

  await repo.insertSession({
    userId: user.id,
    refreshTokenHash: hashOpaqueToken(refreshToken),
    expiresAt,
    userAgent: meta.userAgent ?? null,
    ip: meta.ip ?? null,
  });

  const accessToken = await signAccessToken(
    { sub: user.id, role: user.role, verified: user.phoneVerifiedAt !== null },
    ACCESS_TOKEN_TTL_SECONDS,
  );

  return { accessToken, refreshToken };
}

async function dispatchChallenge(
  phone: string,
  purpose: OtpPurpose,
): Promise<OtpDispatchResult> {
  const provider = requireProvider();

  if (!provider.startChallenge) {
    throw unsupported('Provider autentikasi ini tidak mengirim kode dari server.');
  }

  const result = await provider.startChallenge({ phone, purpose });

  return {
    sent: result.delivered,
    devCode: result.devCode ?? null,
  };
}

/* -------------------------------------------------------------------------- */
/* OTP                                                                        */
/* -------------------------------------------------------------------------- */

export async function requestOtp(input: {
  phone: string;
  purpose: OtpPurpose;
}): Promise<OtpDispatchResult> {
  const phone = requirePhone(input.phone);

  // A registration OTP is pointless when the phone already has an account.
  if (input.purpose === 'register') {
    const existing = await repo.findUserByPhone(phone);
    if (existing) throw new ApiError('PHONE_ALREADY_REGISTERED');
  }

  // Avoid paying a gateway to send a login code to a number without an account.
  if (input.purpose === 'login') {
    const existing = await repo.findUserByPhone(phone);
    if (!existing) throw new ApiError('PHONE_NOT_REGISTERED');
  }

  return dispatchChallenge(phone, input.purpose);
}

/** Checks a register/reset code without consuming it. */
export async function verifyOtpOnly(input: {
  phone: string;
  purpose: 'register' | 'reset';
  code: string;
}): Promise<{ valid: true }> {
  const phone = requirePhone(input.phone);

  if (input.purpose === 'register') {
    const existing = await repo.findUserByPhone(phone);
    if (existing) throw new ApiError('PHONE_ALREADY_REGISTERED');
  }

  const provider = requireProvider();

  if (!provider.checkChallenge) {
    throw unsupported('Provider autentikasi ini tidak mendukung verifikasi kode di server.');
  }

  await provider.checkChallenge({ phone, purpose: input.purpose, code: input.code });

  return { valid: true };
}

/* -------------------------------------------------------------------------- */
/* Registration                                                               */
/* -------------------------------------------------------------------------- */

export async function register(
  input: {
    phone: string;
    code: string;
    name: string;
    role: 'customer' | 'vendor';
    password?: string;
  },
  meta: RequestMeta,
): Promise<AuthResult> {
  const phone = requirePhone(input.phone);
  const provider = requireProvider();

  if (!provider.verifyChallenge) {
    throw unsupported('Provider autentikasi ini tidak mendukung pendaftaran dengan kode.');
  }

  const identity = await provider.verifyChallenge({
    phone,
    purpose: 'register',
    code: input.code,
  });

  const existing = await repo.findUserByPhone(phone);
  if (existing) throw new ApiError('PHONE_ALREADY_REGISTERED');

  const passwordHash = input.password ? await hashPassword(input.password) : null;

  const user = await repo.insertUser({
    phone,
    phoneVerifiedAt: identity.phoneVerified ? new Date() : null,
    passwordHash,
    name: input.name,
    role: input.role,
  });

  const tokens = await createSession(user, meta);
  return { user: toPublicUser(user), tokens };
}

/* -------------------------------------------------------------------------- */
/* Login / session                                                            */
/* -------------------------------------------------------------------------- */

export async function login(
  input: { phone: string; password?: string; code?: string },
  meta: RequestMeta,
): Promise<AuthResult> {
  const phone = requirePhone(input.phone);
  const provider = requireProvider();
  const user = await repo.findUserByPhone(phone);

  if (input.code) {
    if (!user) throw new ApiError('INVALID_CREDENTIALS');

    if (!provider.verifyChallenge) {
      throw unsupported('Provider autentikasi ini tidak mendukung masuk dengan kode.');
    }

    await provider.verifyChallenge({ phone, purpose: 'login', code: input.code });

    const verified = user.phoneVerifiedAt
      ? user
      : ((await repo.markPhoneVerified(user.id)) ?? user);

    const tokens = await createSession(verified, meta);
    return { user: toPublicUser(verified), tokens };
  }

  if (!input.password) throw new ApiError('INVALID_CREDENTIALS');

  if (!provider.verifyPassword) {
    throw unsupported('Provider autentikasi ini tidak mendukung masuk dengan password.');
  }

  const identity = await provider.verifyPassword({ phone, password: input.password });
  const currentUser = user ?? (await repo.findUserByPhone(phone));

  if (!currentUser) throw new ApiError('INVALID_CREDENTIALS');

  if (env().REQUIRE_PHONE_VERIFICATION && !identity.phoneVerified) {
    throw new ApiError('PHONE_NOT_VERIFIED');
  }

  const tokens = await createSession(currentUser, meta);
  return { user: toPublicUser(currentUser), tokens };
}

export async function refresh(rawRefreshToken: string): Promise<AuthResult> {
  const found = await repo.findSessionWithUser(hashOpaqueToken(rawRefreshToken));

  if (!found) {
    throw new ApiError('UNAUTHORIZED', 'Sesi tidak valid. Silakan masuk kembali.');
  }

  if (found.session.expiresAt.getTime() <= Date.now()) {
    await repo.revokeSession(found.session.id);
    throw new ApiError('UNAUTHORIZED', 'Sesi sudah kedaluwarsa. Silakan masuk kembali.');
  }

  if (found.user.deletedAt) {
    await repo.revokeSession(found.session.id);
    throw new ApiError('UNAUTHORIZED');
  }

  // Rotation: the old refresh token stops working immediately.
  const nextRefreshToken = generateOpaqueToken();
  await repo.rotateSession({
    sessionId: found.session.id,
    refreshTokenHash: hashOpaqueToken(nextRefreshToken),
    expiresAt: addSeconds(new Date(), REFRESH_TOKEN_TTL_SECONDS),
  });

  const accessToken = await signAccessToken(
    {
      sub: found.user.id,
      role: found.user.role,
      verified: found.user.phoneVerifiedAt !== null,
    },
    ACCESS_TOKEN_TTL_SECONDS,
  );

  return {
    user: toPublicUser(found.user),
    tokens: { accessToken, refreshToken: nextRefreshToken },
  };
}

export async function logout(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;
  await repo.revokeSessionByHash(hashOpaqueToken(rawRefreshToken));
}

export async function getMe(userId: string): Promise<PublicUser> {
  const user = await repo.findUserById(userId);
  if (!user) throw new ApiError('UNAUTHORIZED');
  return toPublicUser(user);
}

/* -------------------------------------------------------------------------- */
/* Password reset                                                             */
/* -------------------------------------------------------------------------- */

export async function requestPasswordReset(input: {
  phone: string;
}): Promise<OtpDispatchResult> {
  const phone = requirePhone(input.phone);
  const user = await repo.findUserByPhone(phone);

  // Generic response: never reveal whether the number exists.
  if (!user) return { sent: true, devCode: null };

  return dispatchChallenge(phone, 'reset');
}

export async function resetPassword(input: {
  phone: string;
  code: string;
  password: string;
}): Promise<{ success: true }> {
  const phone = requirePhone(input.phone);
  const provider = requireProvider();

  if (!provider.verifyChallenge) {
    throw unsupported('Provider autentikasi ini tidak mendukung atur ulang password.');
  }

  await provider.verifyChallenge({ phone, purpose: 'reset', code: input.code });

  const user = await repo.findUserByPhone(phone);
  if (!user) throw new ApiError('INVALID_OTP');

  const passwordHash = await hashPassword(input.password);

  await repo.updateUserPassword(user.id, passwordHash);
  await repo.revokeAllSessions(user.id);

  return { success: true };
}

export async function changePassword(
  userId: string,
  input: { currentPassword?: string; password: string },
  meta: RequestMeta,
): Promise<AuthResult> {
  const provider = requireProvider();

  if (!provider.capabilities.password) {
    throw unsupported('Provider autentikasi ini tidak memakai password.');
  }

  const user = await repo.findUserById(userId);
  if (!user) throw new ApiError('UNAUTHORIZED');

  if (user.passwordHash) {
    if (!input.currentPassword) {
      throw new ApiError('BAD_REQUEST', 'Password saat ini wajib diisi.');
    }

    const valid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!valid) throw new ApiError('INVALID_CREDENTIALS', 'Password saat ini salah.');
  }

  const passwordHash = await hashPassword(input.password);
  await repo.updateUserPassword(userId, passwordHash);
  await repo.revokeAllSessions(userId);

  // Keep the current device signed in with a brand new session.
  const tokens = await createSession(user, meta);
  return { user: toPublicUser(user), tokens };
}
