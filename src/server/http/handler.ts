import { NextResponse, type NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { env } from '@/server/env';
import { limiter } from '@/server/rate-limit';
import { getAuthUser, getClientIp, type AuthUser } from './auth';
import { ApiError, validationError } from './errors';
import { jsonError } from './response';
import type { UserRole } from '@/shared/types';

export type AuthRequirement = 'public' | 'optional' | 'authenticated' | UserRole;

export interface RouteContext {
  req: NextRequest;
  user: AuthUser | null;
  params: Record<string, string>;
  ip: string;
}

export interface RouteOptions {
  /** Defaults to `public`. */
  auth?: AuthRequirement;
  /** Simple per-IP limit applied before the handler runs. */
  rateLimit?: { limit: number; windowMs: number; scope?: string };
  /** Success status code. Defaults to 200. */
  status?: number;
}

export interface RouteSegment {
  params: Promise<Record<string, string>>;
}

/**
 * Wraps a route handler with the conventions this project relies on:
 * CSRF origin check, auth resolution, rate limiting, error mapping and
 * consistent JSON envelopes.
 *
 * Handlers stay free of boilerplate and never return a raw object.
 */
export function withRoute(
  options: RouteOptions,
  handler: (ctx: RouteContext) => Promise<unknown>,
): (req: NextRequest, segment: RouteSegment) => Promise<Response> {
  return async (req, segment) => {
    try {
      assertSameOrigin(req);

      const user = await getAuthUser(req);
      enforceAuth(options.auth ?? 'public', user);

      const ip = getClientIp(req);

      if (options.rateLimit) {
        const scope = options.rateLimit.scope ?? new URL(req.url).pathname;
        await enforceRateLimit(
          `${scope}:${ip}`,
          options.rateLimit.limit,
          options.rateLimit.windowMs,
        );
      }

      const params = segment?.params ? await segment.params : {};
      const result = await handler({ req, user, params, ip });

      if (result instanceof NextResponse) return result;
      if (result instanceof Response) return result;

      return NextResponse.json(
        { data: result ?? null },
        {
          status: options.status ?? 200,
          headers: { 'Cache-Control': 'no-store' },
        },
      );
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<void> {
  const result = await limiter.hit(key, limit, windowMs);
  if (result.allowed) return;

  const retryAfterSeconds = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
  throw new ApiError('RATE_LIMITED', undefined, { retryAfter: retryAfterSeconds });
}

function enforceAuth(requirement: AuthRequirement, user: AuthUser | null): void {
  if (requirement === 'public' || requirement === 'optional') return;

  if (!user) throw new ApiError('UNAUTHORIZED');

  if (requirement !== 'authenticated' && user.role !== requirement) {
    throw new ApiError('FORBIDDEN');
  }

  if (env().REQUIRE_PHONE_VERIFICATION && !user.phoneVerified) {
    throw new ApiError('PHONE_NOT_VERIFIED');
  }
}

function assertSameOrigin(req: NextRequest): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;

  const origin = req.headers.get('origin');

  if (!origin) {
    // Browsers always send Origin on cross-site-capable requests. A missing
    // Origin in production means a non-browser client, which we reject.
    if (env().NODE_ENV === 'production') {
      throw new ApiError('FORBIDDEN', 'Origin header wajib ada.');
    }
    return;
  }

  const allowed = new Set<string>();

  const host = req.headers.get('host');
  if (host) allowed.add(host);

  try {
    allowed.add(new URL(env().APP_URL).host);
  } catch {
    // APP_URL is validated at boot; ignore here.
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError('FORBIDDEN', 'Origin tidak valid.');
  }

  if (!allowed.has(originHost)) {
    throw new ApiError('FORBIDDEN', 'Origin tidak diizinkan.');
  }
}

function toErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return jsonError(error);
  }

  if (error instanceof ZodError) {
    return jsonError(validationError(error));
  }

  console.error('[api] unhandled error:', error);
  return jsonError(new ApiError('INTERNAL_ERROR'));
}

/** Parses and validates a JSON body. Throws a mapped ApiError on failure. */
export async function parseJson<T>(
  req: NextRequest,
  schema: {
    safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: ZodError };
  },
): Promise<T> {
  let raw: unknown;

  try {
    raw = await req.json();
  } catch {
    throw new ApiError('INVALID_JSON');
  }

  const result = schema.safeParse(raw);
  if (!result.success) throw validationError(result.error);

  return result.data;
}

/** Validates query-string parameters. */
export function parseQuery<T>(
  req: NextRequest,
  schema: {
    safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: ZodError };
  },
): T {
  const entries: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((value, key) => {
    entries[key] = value;
  });

  const result = schema.safeParse(entries);
  if (!result.success) throw validationError(result.error);

  return result.data;
}
