import { ZodError } from 'zod';

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'INVALID_JSON'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'PHONE_NOT_VERIFIED'
  | 'INVALID_CREDENTIALS'
  | 'PHONE_ALREADY_REGISTERED'
  | 'PHONE_NOT_REGISTERED'
  | 'PASSWORD_NOT_SET'
  | 'INVALID_PHONE'
  | 'INVALID_OTP'
  | 'OTP_EXPIRED'
  | 'OTP_TOO_MANY_ATTEMPTS'
  | 'OTP_DELIVERY_FAILED'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'NOT_IMPLEMENTED'
  | 'INTERNAL_ERROR';

const DEFAULT_MESSAGES: Record<ErrorCode, string> = {
  BAD_REQUEST: 'Permintaan tidak valid.',
  INVALID_JSON: 'Body permintaan harus berupa JSON yang valid.',
  VALIDATION_ERROR: 'Data yang dikirim tidak valid.',
  UNAUTHORIZED: 'Anda harus masuk terlebih dahulu.',
  FORBIDDEN: 'Anda tidak memiliki akses ke resource ini.',
  PHONE_NOT_VERIFIED: 'Verifikasi nomor HP Anda terlebih dahulu.',
  INVALID_CREDENTIALS: 'Nomor HP atau password salah.',
  PHONE_ALREADY_REGISTERED: 'Nomor HP sudah terdaftar.',
  PHONE_NOT_REGISTERED: 'Nomor HP belum terdaftar. Daftar akun terlebih dahulu.',
  PASSWORD_NOT_SET:
    'Akun ini belum punya password. Masuk dengan kode OTP, lalu atur password di Pengaturan.',
  INVALID_PHONE: 'Nomor HP tidak valid.',
  INVALID_OTP: 'Kode OTP salah atau sudah tidak berlaku.',
  OTP_EXPIRED: 'Kode OTP sudah kedaluwarsa.',
  OTP_TOO_MANY_ATTEMPTS: 'Terlalu banyak percobaan OTP. Minta kode baru.',
  OTP_DELIVERY_FAILED: 'Kode OTP gagal dikirim. Coba lagi sebentar lagi.',
  RATE_LIMITED: 'Terlalu banyak percobaan. Coba lagi nanti.',
  NOT_FOUND: 'Resource tidak ditemukan.',
  NOT_IMPLEMENTED: 'Fitur ini belum tersedia.',
  INTERNAL_ERROR: 'Terjadi kesalahan pada server.',
};

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  INVALID_JSON: 400,
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  PHONE_NOT_VERIFIED: 403,
  INVALID_CREDENTIALS: 401,
  PHONE_ALREADY_REGISTERED: 409,
  PHONE_NOT_REGISTERED: 404,
  PASSWORD_NOT_SET: 409,
  INVALID_PHONE: 422,
  INVALID_OTP: 400,
  OTP_EXPIRED: 410,
  OTP_TOO_MANY_ATTEMPTS: 429,
  OTP_DELIVERY_FAILED: 503,
  RATE_LIMITED: 429,
  NOT_FOUND: 404,
  NOT_IMPLEMENTED: 501,
  INTERNAL_ERROR: 500,
};

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message?: string, details?: unknown) {
    super(message ?? DEFAULT_MESSAGES[code]);
    this.name = 'ApiError';
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.details = details;
  }
}

export interface FieldErrors {
  [fieldPath: string]: string;
}

export function fieldErrorsFromZod(error: ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.') || '_form';
    if (!fields[path]) fields[path] = issue.message;
  }
  return fields;
}

export function validationError(error: ZodError): ApiError {
  return new ApiError('VALIDATION_ERROR', undefined, { fields: fieldErrorsFromZod(error) });
}
