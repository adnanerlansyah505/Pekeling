import { z } from 'zod';

/**
 * Environment is validated lazily so that `next build` succeeds on a fresh
 * checkout before the developer has filled in `.env.local`.
 *
 * Never import this module from client components.
 */

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z
      .string()
      .min(1, 'DATABASE_URL is required. Copy .env.example to .env.local and fill it in.'),
    APP_URL: z.string().url().default('http://localhost:3000'),
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters.'),
    JWT_REFRESH_PEPPER: z.string().min(32, 'JWT_REFRESH_PEPPER must be at least 32 characters.'),
    REQUIRE_PHONE_VERIFICATION: z
      .string()
      .optional()
      .transform((value) => value === 'true'),

    /**
     * Identity provider: who verifies the user. `local` owns OTP + password in
     * this app. External values are resolved through the provider registry, so
     * adding one does not require changing this schema.
     */
    AUTH_PROVIDER: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z][a-z0-9-]*$/, 'AUTH_PROVIDER must be a lowercase slug, e.g. `local`.')
      .default('local'),

    /** OTP delivery adapter. Only used by the `local` auth provider. */
    OTP_PROVIDER: z.enum(['console', 'otp-id']).default('console'),
    OTP_CHANNEL: z.enum(['whatsapp', 'sms']).default('whatsapp'),
    /** Optional second channel when the first one cannot deliver. */
    OTP_FALLBACK_CHANNEL: z.enum(['', 'whatsapp', 'sms']).default('sms'),
    OTP_BRAND: z.string().trim().min(1).max(40).default('Pekeling'),
    OTPID_API_KEY: z.string().trim().optional(),
    OTPID_BASE_URL: z.string().url().default('https://api.otp.id'),
    OTPID_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60_000).default(10_000),

    ALLOW_DEV_OTP_PREVIEW: z
      .string()
      .optional()
      .transform((value) => value === 'true'),
    EMAIL_PROVIDER: z.enum(['console', 'smtp']).default('console'),
    SMTP_URL: z.string().optional(),
    EMAIL_FROM: z.string().default('Pekeling <no-reply@pekeling.local>'),
    ALLOW_DEV_EMAIL_PREVIEW: z
      .string()
      .optional()
      .transform((value) => value === 'true'),
    UPSTASH_REDIS_URL: z.string().optional(),
    UPSTASH_REDIS_TOKEN: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.OTP_PROVIDER === 'otp-id' && !value.OTPID_API_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['OTPID_API_KEY'],
        message: 'OTPID_API_KEY is required when OTP_PROVIDER=otp-id.',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  cached = parsed.data;
  return cached;
}

/** True when verification/reset links may be returned in API responses. */
export function devEmailPreviewEnabled(): boolean {
  const current = env();
  return current.NODE_ENV === 'development' && current.ALLOW_DEV_EMAIL_PREVIEW;
}

/** True when OTP codes may be returned in API responses (development only). */
export function devOtpPreviewEnabled(): boolean {
  const current = env();
  return current.NODE_ENV === 'development' && current.ALLOW_DEV_OTP_PREVIEW;
}

export function isProduction(): boolean {
  return env().NODE_ENV === 'production';
}
