import { withRoute, parseJson } from '@/server/http/handler';
import { clearAuthCookies } from '@/server/http/cookies';
import { jsonOk } from '@/server/http/response';
import { resetPassword } from '@/server/modules/auth/service';
import { resetPasswordSchema } from '@/shared/schemas/auth';

export const runtime = 'nodejs';

export const POST = withRoute(
  {
    rateLimit: { limit: 10, windowMs: 15 * 60 * 1000, scope: 'auth:reset-password' },
  },
  async ({ req }) => {
    const body = await parseJson(req, resetPasswordSchema);

    await resetPassword({ phone: body.phone, code: body.code, password: body.password });

    const response = jsonOk({ success: true });
    return clearAuthCookies(response);
  },
);
