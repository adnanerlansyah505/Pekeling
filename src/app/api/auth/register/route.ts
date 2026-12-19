import { withRoute, parseJson } from '@/server/http/handler';
import { setAuthCookies } from '@/server/http/cookies';
import { jsonOk } from '@/server/http/response';
import { register } from '@/server/modules/auth/service';
import { registerSchema } from '@/shared/schemas/auth';

export const runtime = 'nodejs';

export const POST = withRoute(
  {
    rateLimit: { limit: 5, windowMs: 15 * 60 * 1000, scope: 'auth:register' },
  },
  async ({ req, ip }) => {
    const body = await parseJson(req, registerSchema);

    const result = await register(
      {
        phone: body.phone,
        code: body.code,
        name: body.name,
        role: body.role,
        password: body.password,
      },
      { userAgent: req.headers.get('user-agent'), ip },
    );

    const response = jsonOk({ user: result.user }, { status: 201 });
    return setAuthCookies(response, result.tokens);
  },
);
