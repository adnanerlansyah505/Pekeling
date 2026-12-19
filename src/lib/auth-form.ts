import { ApiClientError } from './api-client';

export interface AuthFormError {
  message: string;
  code: string | null;
  fields: Record<string, string>;
  retryAfter: number | null;
}

/** Normalises anything thrown by `api.*` into state a form can render. */
export function toAuthFormError(error: unknown): AuthFormError {
  if (error instanceof ApiClientError) {
    return {
      message: error.message,
      code: error.code,
      fields: error.fieldErrors ?? {},
      retryAfter: error.retryAfter,
    };
  }

  return {
    message: 'Terjadi kesalahan. Coba lagi sebentar lagi.',
    code: null,
    fields: {},
    retryAfter: null,
  };
}
