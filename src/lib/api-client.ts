export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(payload: ApiErrorPayload, status: number) {
    super(payload.message);
    this.name = 'ApiClientError';
    this.code = payload.code;
    this.status = status;
    this.details = payload.details;
  }

  /** Field-level messages produced by Zod validation on the server. */
  get fieldErrors(): Record<string, string> | null {
    const details = this.details;
    if (!details || typeof details !== 'object') return null;
    const fields = (details as { fields?: unknown }).fields;
    if (!fields || typeof fields !== 'object') return null;
    return fields as Record<string, string>;
  }

  get retryAfter(): number | null {
    const details = this.details;
    if (!details || typeof details !== 'object') return null;
    const value = (details as { retryAfter?: unknown }).retryAfter;
    return typeof value === 'number' ? value : null;
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown };

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
  allowRetry = true,
): Promise<T> {
  const { body, headers, ...rest } = options;

  const response = await fetch(path, {
    ...rest,
    credentials: 'include',
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(headers ?? {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload = (await parseBody(response)) as { data?: T; error?: ApiErrorPayload } | null;

  const isAuthEndpoint = path.startsWith('/api/auth/');

  if (response.status === 401 && allowRetry && !isAuthEndpoint) {
    const refreshed = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });

    if (refreshed.ok) return request<T>(path, options, false);
  }

  if (!response.ok) {
    throw new ApiClientError(
      payload?.error ?? {
        code: 'INTERNAL_ERROR',
        message: 'Terjadi kesalahan. Coba lagi sebentar lagi.',
      },
      response.status,
    );
  }

  return (payload?.data ?? null) as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};
