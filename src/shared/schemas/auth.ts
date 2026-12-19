import { z } from 'zod';
import {
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  OTP_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@/shared/constants';
import { normalizePhone } from '@/shared/phone';

/**
 * Accepts `812...`, `0812...`, `62812...` or `+62812...` and normalises to
 * E.164 (`+62812...`). The form renders a `+62` prefix, so most values arrive
 * as national digits.
 */
export const phoneSchema = z
  .string()
  .trim()
  .min(9, 'Nomor HP wajib diisi.')
  .max(20, 'Nomor HP terlalu panjang.')
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Nomor HP tidak valid. Gunakan nomor Indonesia, mis. 812 3456 7890.',
      });
      return z.NEVER;
    }
    return normalized;
  });

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `Kode OTP harus ${OTP_LENGTH} digit.`);

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password minimal ${PASSWORD_MIN_LENGTH} karakter.`)
  .max(PASSWORD_MAX_LENGTH, `Password maksimal ${PASSWORD_MAX_LENGTH} karakter.`)
  .regex(/[a-zA-Z]/, 'Password harus mengandung minimal satu huruf.')
  .regex(/[0-9]/, 'Password harus mengandung minimal satu angka.');

export const nameSchema = z
  .string()
  .trim()
  .min(NAME_MIN_LENGTH, `Nama minimal ${NAME_MIN_LENGTH} karakter.`)
  .max(NAME_MAX_LENGTH, `Nama maksimal ${NAME_MAX_LENGTH} karakter.`);

export const roleSchema = z.enum(['customer', 'vendor'], {
  errorMap: () => ({ message: 'Pilih peran terlebih dahulu.' }),
});

export const otpPurposeSchema = z.enum(['register', 'login', 'reset']);

export type OtpPurposeInput = z.infer<typeof otpPurposeSchema>;

export const requestOtpSchema = z.object({
  phone: phoneSchema,
  purpose: otpPurposeSchema,
});

export type RequestOtpInput = z.infer<typeof requestOtpSchema>;

/** Checks a registration/reset code without consuming it. */
export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  purpose: z.enum(['register', 'reset']),
  code: otpCodeSchema,
});

export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const registerSchema = z.object({
  phone: phoneSchema,
  code: otpCodeSchema,
  name: nameSchema,
  role: roleSchema,
  /**
   * Optional in the API for compatibility with older clients. The current
   * registration UI requires a password so future logins do not need OTP.
   */
  password: passwordSchema.optional(),
  acceptTerms: z
    .boolean()
    .refine((value) => value === true, 'Anda harus menyetujui syarat dan ketentuan.'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({
    phone: phoneSchema,
    password: z.string().min(1, 'Password wajib diisi.').optional(),
    code: otpCodeSchema.optional(),
  })
  .refine((data) => Boolean(data.password || data.code), {
    path: ['password'],
    message: 'Masukkan password atau kode OTP.',
  });

export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  phone: phoneSchema,
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    phone: phoneSchema,
    code: otpCodeSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi password tidak sama.',
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    /** Required only when the account already has a password. */
    currentPassword: z.string().optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi password tidak sama.',
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
