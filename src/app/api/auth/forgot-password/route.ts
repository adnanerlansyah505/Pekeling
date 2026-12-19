import { withRoute, parseJson } from '@/server/http/handler';
import { requestPasswordReset } from '@/server/modules/auth/service';
import { forgotPasswordSchema } from '@/shared/schemas/auth';

export const runtime = 'nodejs';

export const POST = withRoute(
  {
    rateLimit: { limit: 3, windowMs: 15 * 60 * 1000, scope: 'auth:forgot-password' },
  },
  async ({ req }) => {
    const body = await parseJson(req, forgotPasswordSchema);
    return requestPasswordReset({ phone: body.phone });
  },
);
