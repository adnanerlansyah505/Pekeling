import { withRoute, parseJson } from '@/server/http/handler';
import { requestOtp } from '@/server/modules/auth/service';
import { requestOtpSchema } from '@/shared/schemas/auth';

export const runtime = 'nodejs';

/** Requests a 6-digit OTP for register, login or password reset. */
export const POST = withRoute(
  {
    rateLimit: { limit: 5, windowMs: 15 * 60 * 1000, scope: 'auth:request-otp' },
  },
  async ({ req }) => {
    const body = await parseJson(req, requestOtpSchema);
    return requestOtp({ phone: body.phone, purpose: body.purpose });
  },
);
