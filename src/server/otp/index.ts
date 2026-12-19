import { env } from '@/server/env';
import { consoleProvider } from './console';
import { createOtpIdProvider } from './otp-id';
import type { OtpMessage, OtpProvider, OtpSendResult } from './types';

export type { OtpMessage, OtpProvider, OtpPurpose, OtpSendResult } from './types';

let cached: { key: string; provider: OtpProvider } | null = null;

function cacheKey(): string {
  const current = env();
  return [
    current.OTP_PROVIDER,
    current.OTP_CHANNEL,
    current.OTP_FALLBACK_CHANNEL,
    current.OTP_BRAND,
    current.OTPID_BASE_URL,
    current.OTPID_TIMEOUT_MS,
    // Never put the key itself in memory as part of a cache key.
    current.OTPID_API_KEY ? 'key:set' : 'key:unset',
  ].join('|');
}

/**
 * OTP delivery is abstracted so the pilot can run free with the console
 * provider and production can plug in a paid gateway. Adding a provider means
 * adding an adapter and one case here; auth never imports a vendor SDK.
 */
function provider(): OtpProvider {
  const current = env();
  const key = cacheKey();

  if (cached?.key === key) return cached.provider;

  let next: OtpProvider;

  switch (current.OTP_PROVIDER) {
    case 'console':
      next = consoleProvider;
      break;
    case 'otp-id':
      next = createOtpIdProvider({
        apiKey: current.OTPID_API_KEY!,
        baseURL: current.OTPID_BASE_URL,
        channel: current.OTP_CHANNEL,
        fallbackChannel: current.OTP_FALLBACK_CHANNEL,
        brand: current.OTP_BRAND,
        timeoutMs: current.OTPID_TIMEOUT_MS,
      });
      break;
  }

  cached = { key, provider: next };
  return next;
}

export async function sendOtp(message: OtpMessage): Promise<OtpSendResult> {
  return provider().send(message);
}
