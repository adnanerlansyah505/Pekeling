import { describe, expect, it } from 'vitest';
import { APIError, type OrderParams, type OrderResult } from '@otp-id/sdk';
import {
  createOtpIdProvider,
  failureFromApiError,
  type OtpIdClientLike,
} from '@/server/otp/otp-id';

const CONFIG = {
  apiKey: 'test-key',
  baseURL: 'https://api.otp.id',
  channel: 'whatsapp' as const,
  fallbackChannel: 'sms' as const,
  brand: 'Pekeling',
  timeoutMs: 5_000,
};

function sentResult(params: OrderParams): OrderResult {
  return {
    otp_id: 'otp-1',
    status: 'sent',
    channel: params.channel,
    number: params.destination ?? '',
    price: 1,
    last_balance: 9,
    expires_at: '2026-01-01 00:00:00',
  };
}

describe('OTP.id adapter', () => {
  it('falls back to SMS with a different external_id', async () => {
    const calls: Array<{ otp: string; params: OrderParams }> = [];

    const client: OtpIdClientLike = {
      async sendOtp(otp, params) {
        calls.push({ otp, params });

        if (params.channel === 'whatsapp') {
          throw new APIError('NUMBER_NOT_ON_WHATSAPP', 'Number is not on WhatsApp', 422);
        }

        return sentResult(params);
      },
    };

    const provider = createOtpIdProvider(CONFIG, client);
    const result = await provider.send({
      to: '+6281234567890',
      code: '123456',
      purpose: 'login',
      externalId: 'otp-row-1',
    });

    expect(result).toMatchObject({
      delivered: true,
      provider: 'otp-id',
      status: 'sent',
      providerRef: 'otp-1',
    });
    expect(calls).toHaveLength(2);
    expect(calls[0]?.params).toMatchObject({
      channel: 'whatsapp',
      destination: '6281234567890',
      external_id: 'otp-row-1',
    });
    expect(calls[1]?.params).toMatchObject({
      channel: 'sms',
      destination: '6281234567890',
    });
    expect(calls[1]?.params.external_id).toBe('otp-row-1_sms');
    expect(calls[1]?.params.external_id).not.toBe(calls[0]?.params.external_id);
  });

  it('does not fall back for a failure the second channel cannot fix', async () => {
    const calls: OrderParams[] = [];

    const client: OtpIdClientLike = {
      async sendOtp(_otp, params) {
        calls.push(params);

        return {
          ...sentResult(params),
          status: 'failed',
          failure: { code: 'INVALID_NUMBER', message: 'invalid' },
        } as OrderResult;
      },
    };

    const provider = createOtpIdProvider(CONFIG, client);
    const result = await provider.send({
      to: '+6281234567890',
      code: '123456',
      purpose: 'reset',
    });

    expect(result.delivered).toBe(false);
    expect(result.failure?.code).toBe('INVALID_NUMBER');
    expect(calls).toHaveLength(1);
  });

  it('maps user-actionable API errors and leaves configuration errors thrown', () => {
    expect(failureFromApiError(new APIError('INVALID_NUMBER', 'bad', 422))).toEqual({
      code: 'INVALID_NUMBER',
      message: 'Nomor HP tidak valid.',
    });

    expect(
      failureFromApiError(new APIError('DESTINATION_RATE_LIMITED', 'slow down', 429)),
    ).toMatchObject({ code: 'DESTINATION_RATE_LIMITED' });

    expect(failureFromApiError(new APIError('UNAUTHORIZED', 'bad key', 401))).toBeNull();
    expect(failureFromApiError(new Error('network'))).toBeNull();
  });
});
