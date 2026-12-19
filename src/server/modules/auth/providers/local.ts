import { devOtpPreviewEnabled } from '@/server/env';
import { sendOtp } from '@/server/otp';
import type { OtpSendResult } from '@/server/otp/types';
import { ApiError } from '@/server/http/errors';
import {
  OTP_LENGTH,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_SECONDS,
  RESEND_COOLDOWN_SECONDS,
} from '@/shared/constants';
import { burnPasswordComparison, verifyPassword } from '../password';
import * as repo from '../repository';
import { addSeconds, digestsEqual, generateOtpCode, hashOtpCode } from '../tokens';
import type {
  AuthProvider,
  AuthPurpose,
  ChallengeRequest,
  ChallengeResult,
  VerifyRequest,
} from './types';

function cooldownError(seconds: number): ApiError {
  return new ApiError('RATE_LIMITED', `Tunggu ${seconds} detik sebelum meminta kode baru.`, {
    retryAfter: seconds,
  });
}

function enforceCooldown(lastSentAt: Date | null): void {
  if (!lastSentAt) return;
  const elapsed = Date.now() - lastSentAt.getTime();
  const remaining = Math.ceil((RESEND_COOLDOWN_SECONDS * 1000 - elapsed) / 1000);
  if (remaining > 0) throw cooldownError(remaining);
}

/** Maps a provider delivery failure onto the error codes the UI understands. */
function deliveryError(result: OtpSendResult): ApiError {
  switch (result.failure?.code) {
    case 'INVALID_NUMBER':
      return new ApiError('INVALID_PHONE');
    case 'DESTINATION_RATE_LIMITED':
      return new ApiError(
        'RATE_LIMITED',
        'Terlalu banyak permintaan OTP untuk nomor ini. Coba lagi beberapa saat.',
        { retryAfter: 600 },
      );
    case 'RATE_LIMITED':
    case 'TOO_FREQUENT':
      return new ApiError('RATE_LIMITED', undefined, { retryAfter: 5 });
    default:
      return new ApiError('OTP_DELIVERY_FAILED', result.failure?.message);
  }
}

async function issueOtp(phone: string, purpose: AuthPurpose): Promise<ChallengeResult> {
  enforceCooldown(await repo.latestOtpCodeAt(phone, purpose));
  await repo.invalidateOtpCodes(phone, purpose);

  const code = generateOtpCode(OTP_LENGTH);

  const otp = await repo.insertOtpCode({
    phone,
    purpose,
    codeHash: hashOtpCode(code),
    expiresAt: addSeconds(new Date(), OTP_TTL_SECONDS),
  });

  let result: OtpSendResult;

  try {
    result = await sendOtp({
      to: phone,
      code,
      purpose,
      externalId: `otp_${otp.id}`,
    });
  } catch (error) {
    // Never leave a live code behind when the gateway could not be reached.
    await repo.invalidateOtpCode(otp.id);
    console.error('[auth] OTP delivery failed:', error instanceof Error ? error.message : error);
    throw new ApiError('OTP_DELIVERY_FAILED');
  }

  if (!result.delivered) {
    await repo.invalidateOtpCode(otp.id);
    throw deliveryError(result);
  }

  return {
    delivered: true,
    devCode: devOtpPreviewEnabled() ? code : null,
    client: null,
  };
}

async function verifyOtp(
  phone: string,
  purpose: AuthPurpose,
  code: string,
  consume: boolean,
): Promise<void> {
  const row = await repo.findLatestOtpCode(phone, purpose);

  if (!row) throw new ApiError('INVALID_OTP');
  if (row.expiresAt.getTime() <= Date.now()) throw new ApiError('OTP_EXPIRED');
  if (row.attempts >= OTP_MAX_ATTEMPTS) throw new ApiError('OTP_TOO_MANY_ATTEMPTS');

  const matches = digestsEqual(hashOtpCode(code), row.codeHash);

  if (!matches) {
    await repo.incrementOtpAttempts(row.id);
    throw new ApiError('INVALID_OTP');
  }

  if (consume) await repo.consumeOtpCode(row.id);
}

function requirePhoneAndCode(input: VerifyRequest): { phone: string; code: string } {
  if (!input.phone || !input.code) throw new ApiError('INVALID_OTP');
  return { phone: input.phone, code: input.code };
}

async function startChallenge(input: ChallengeRequest): Promise<ChallengeResult> {
  return issueOtp(input.phone, input.purpose);
}

async function checkChallenge(input: VerifyRequest): Promise<void> {
  const { phone, code } = requirePhoneAndCode(input);
  if (!input.purpose) throw new ApiError('BAD_REQUEST');
  await verifyOtp(phone, input.purpose, code, false);
}

async function verifyChallenge(input: VerifyRequest) {
  const { phone, code } = requirePhoneAndCode(input);
  if (!input.purpose) throw new ApiError('BAD_REQUEST');
  await verifyOtp(phone, input.purpose, code, true);
  return { provider: 'local', phone, phoneVerified: true };
}

async function verifyPhonePassword(input: VerifyRequest) {
  if (!input.phone || !input.password) throw new ApiError('INVALID_CREDENTIALS');

  const user = await repo.findUserByPhone(input.phone);

  if (!user) {
    await burnPasswordComparison(input.password);
    throw new ApiError('PHONE_NOT_REGISTERED');
  }

  if (!user.passwordHash) {
    await burnPasswordComparison(input.password);
    throw new ApiError('PASSWORD_NOT_SET');
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) throw new ApiError('INVALID_CREDENTIALS');

  return {
    provider: 'local',
    phone: input.phone,
    phoneVerified: user.phoneVerifiedAt !== null,
  };
}

export function createLocalProvider(): AuthProvider {
  return {
    id: 'local',
    mode: 'server',
    capabilities: {
      otp: true,
      password: true,
      passwordReset: true,
      registration: true,
    },
    client: null,
    startChallenge,
    checkChallenge,
    verifyChallenge,
    verifyPassword: verifyPhonePassword,
  };
}
