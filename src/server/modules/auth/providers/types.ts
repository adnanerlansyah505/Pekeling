import type {
  AuthCapabilities,
  AuthClientStrategy,
  AuthMode,
} from '@/shared/auth-provider';

export type AuthPurpose = 'register' | 'login' | 'reset';

export interface ChallengeRequest {
  /** E.164 phone number (`+628...`). */
  phone: string;
  purpose: AuthPurpose;
}

export interface ChallengeResult {
  /** True when the challenge was accepted for delivery/storage. */
  delivered: boolean;
  /** Development-only preview of the generated code. */
  devCode?: string | null;
  /** Present when the client must complete the challenge with an SDK. */
  client?: AuthClientStrategy | null;
}

export interface VerifyRequest {
  phone?: string;
  purpose?: AuthPurpose;
  code?: string;
  password?: string;
  /** Opaque credential for external providers (ID token, assertion, ...). */
  credential?: string;
}

export interface AuthIdentity {
  provider: string;
  phone: string;
  phoneVerified: boolean;
  /** Provider-side identifier (Firebase uid, Supabase sub, ...). */
  externalId?: string;
}

/**
 * Contract every identity provider implements.
 *
 * Invariant: a provider only verifies an identity. Creating/looking up the
 * local `users` row and issuing our own session cookies always stays inside
 * `AuthService`, so switching providers cannot change the session model.
 *
 * Methods are optional: a provider that does not support a strategy simply
 * omits it, and `AuthService` answers with `NOT_IMPLEMENTED`.
 */
export interface AuthProvider {
  readonly id: string;
  readonly mode: AuthMode;
  readonly capabilities: AuthCapabilities;
  readonly client?: AuthClientStrategy | null;

  /** Send/store a challenge (OTP) for the given phone and purpose. */
  startChallenge?(input: ChallengeRequest): Promise<ChallengeResult>;

  /** Check a challenge without consuming it (used by the verify step). */
  checkChallenge?(input: VerifyRequest): Promise<void>;

  /** Verify a challenge and consume it. */
  verifyChallenge?(input: VerifyRequest): Promise<AuthIdentity>;

  /** Verify a phone + password combination. */
  verifyPassword?(input: VerifyRequest): Promise<AuthIdentity>;
}
