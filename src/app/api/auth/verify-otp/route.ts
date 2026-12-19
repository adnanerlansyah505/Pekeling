import { withRoute, parseJson } from '@/server/http/handler';
import { verifyOtpOnly } from '@/server/modules/auth/service';
import { verifyOtpSchema } from '@/shared/schemas/auth';

export const runtime = 'nodejs';

/**
 * Checks a registration or password-reset code without consuming it.
 *
 * The multi-step forms use this to show a wrong code on the verification
 * screen. The actual consumption happens in register/reset-password.
 */
export const POST = withRoute(
  {
    rateLimit: { limit: 10, windowMs: 15 * 60 * 1000, scope: 'auth:verify-otp' },
  },
  async ({ req }) => {
    const body = await parseJson(req, verifyOtpSchema);
    return verifyOtpOnly(body);
  },
);
