import { APIError, OtpIdClient, type OrderParams, type OrderResult } from '@otp-id/sdk';
import { OTP_TTL_SECONDS } from '@/shared/constants';
import type { OtpMessage, OtpFailure, OtpProvider, OtpSendResult } from './types';

export type OtpIdChannel = 'whatsapp' | 'sms';

export interface OtpIdConfig {
  apiKey: string;
  baseURL: string;
  channel: OtpIdChannel;
  fallbackChannel: OtpIdChannel | '';
  brand: string;
  timeoutMs: number;
}

/** Narrow port so tests can inject a fake client. */
export interface OtpIdClientLike {
  sendOtp(otp: string, params: OrderParams): Promise<OrderResult>;
}

/**
 * Delivery failures that are worth retrying over another channel. A number
 * without WhatsApp is the common case; a temporarily unavailable channel is
 * the other.
 */
const FALLBACK_CODES = new Set([
  'NUMBER_NOT_ON_WHATSAPP',
  'CHANNEL_UNAVAILABLE',
  'PROVIDER_UNAVAILABLE',
]);

/** Turns an SDK `APIError` into a user-actionable failure, or null when it is
 * a configuration/transport problem that should surface as a server error. */
export function failureFromApiError(error: unknown): OtpFailure | null {
  if (!(error instanceof APIError)) return null;

  switch (error.code) {
    case 'INVALID_NUMBER':
      return { code: 'INVALID_NUMBER', message: 'Nomor HP tidak valid.' };
    case 'DESTINATION_RATE_LIMITED':
      return {
        code: 'DESTINATION_RATE_LIMITED',
        message: 'Terlalu banyak permintaan OTP untuk nomor ini. Coba lagi beberapa saat.',
      };
    case 'RATE_LIMITED':
      return { code: 'RATE_LIMITED', message: 'Layanan OTP sedang sibuk. Coba lagi sebentar.' };
    case 'NUMBER_NOT_ON_WHATSAPP':
      return {
        code: 'NUMBER_NOT_ON_WHATSAPP',
        message: 'Nomor ini belum terdaftar di WhatsApp, coba lewat SMS.',
      };
    case 'CHANNEL_UNAVAILABLE':
      return { code: 'CHANNEL_UNAVAILABLE', message: 'Channel OTP sedang tidak tersedia.' };
    case 'PROVIDER_UNAVAILABLE':
      return {
        code: 'PROVIDER_UNAVAILABLE',
        message: 'Layanan OTP sedang tidak tersedia. Coba lagi nanti.',
      };
    case 'TOO_FREQUENT':
      return {
        code: 'TOO_FREQUENT',
        message: 'Terlalu banyak permintaan OTP. Coba lagi beberapa saat.',
      };
    case 'INSUFFICIENT_BALANCE':
    case 'INTERNAL_ERROR':
      return {
        code: error.code,
        message: 'Layanan OTP sedang tidak tersedia. Coba lagi nanti.',
      };
    default:
      // UNAUTHORIZED, IP_NOT_ALLOWED, INVALID_CHANNEL, VALIDATION_ERROR,
      // DUPLICATE_EXTERNAL_ID, INVALID_RESPONSE: these are misconfiguration or
      // transport issues, not something the end user can fix.
      return null;
  }
}

async function deliver(
  client: OtpIdClientLike,
  config: OtpIdConfig,
  channel: OtpIdChannel,
  message: OtpMessage,
  externalId: string,
): Promise<OtpSendResult> {
  const destination = message.to.replace(/\D/g, '');

  try {
    const result = await client.sendOtp(message.code, {
      channel,
      destination,
      brand: config.brand,
      ttl: OTP_TTL_SECONDS,
      external_id: externalId,
    });

    const delivered = result.status !== 'failed';

    if (!delivered) {
      console.warn('[otp-id] delivery failed', {
        channel,
        status: result.status,
        code: result.failure?.code ?? 'DELIVERY_FAILED',
        purpose: message.purpose,
      });
    }

    return {
      delivered,
      provider: 'otp-id',
      status: result.status,
      providerRef: result.otp_id,
      failure: delivered
        ? null
        : {
            code: result.failure?.code ?? 'DELIVERY_FAILED',
            message: result.failure?.message ?? 'Kode OTP gagal dikirim.',
          },
    };
  } catch (error) {
    const failure = failureFromApiError(error);

    if (failure) {
      console.warn('[otp-id] send rejected', {
        channel,
        code: failure.code,
        purpose: message.purpose,
      });

      return {
        delivered: false,
        provider: 'otp-id',
        status: 'failed',
        providerRef: null,
        failure,
      };
    }

    console.error('[otp-id] send error:', error instanceof Error ? error.message : error);
    throw error;
  }
}

export function createOtpIdProvider(
  config: OtpIdConfig,
  injectedClient?: OtpIdClientLike,
): OtpProvider {
  const client =
    injectedClient ??
    new OtpIdClient(config.apiKey, {
      baseURL: config.baseURL,
      timeoutMs: config.timeoutMs,
    });

  const fallbackChannel =
    config.fallbackChannel && config.fallbackChannel !== config.channel
      ? config.fallbackChannel
      : null;

  return {
    name: 'otp-id',

    async send(message: OtpMessage): Promise<OtpSendResult> {
      const baseId = message.externalId ?? `otp_${Date.now()}`;

      let result = await deliver(client, config, config.channel, message, baseId);

      if (
        !result.delivered &&
        fallbackChannel &&
        result.failure &&
        FALLBACK_CODES.has(result.failure.code)
      ) {
        // A different external_id is required: reusing the failed one would
        // return the original transaction and never send on the fallback.
        result = await deliver(
          client,
          config,
          fallbackChannel,
          message,
          `${baseId}_${fallbackChannel}`,
        );
      }

      return result;
    },
  };
}
