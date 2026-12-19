export type UserRole = 'customer' | 'vendor' | 'admin';

/** The user shape that is safe to send to the browser. Never includes hashes. */
export interface PublicUser {
  id: string;
  /** E.164, e.g. +628123456789. */
  phone: string;
  name: string;
  role: UserRole;
  phoneVerified: boolean;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ApiSuccessBody<T> {
  data: T;
}
