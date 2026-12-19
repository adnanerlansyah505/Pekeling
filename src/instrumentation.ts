import {
  AUTH_PROVIDER_IDS,
  type AuthProviderId,
} from '@/shared/auth-provider';

/**
 * Boot-time configuration checks.
 *
 * Kept intentionally free of Node-only imports (database, crypto, SDKs) so it
 * can be compiled for the edge runtime too. The adapter registry itself is
 * type-checked against `AUTH_PROVIDER_IDS`, so a valid id always has an
 * implementation.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME && process.env.NEXT_RUNTIME !== 'nodejs') return;

  const provider = (process.env.AUTH_PROVIDER ?? 'local').trim().toLowerCase();

  if (!AUTH_PROVIDER_IDS.includes(provider as AuthProviderId)) {
    throw new Error(
      `AUTH_PROVIDER "${provider}" belum terdaftar. Tersedia: ${AUTH_PROVIDER_IDS.join(', ')}.`,
    );
  }

  // Keep the most expensive failure out of the first user request. The full
  // env schema still validates URLs, numbers, and the rest lazily.
  const otpProvider = (process.env.OTP_PROVIDER ?? 'console').trim().toLowerCase();

  if (otpProvider !== 'console' && otpProvider !== 'otp-id') {
    throw new Error(`OTP_PROVIDER "${otpProvider}" tidak dikenal. Gunakan console atau otp-id.`);
  }

  if (otpProvider === 'otp-id' && !process.env.OTPID_API_KEY?.trim()) {
    throw new Error('OTPID_API_KEY wajib diisi ketika OTP_PROVIDER=otp-id.');
  }
}
