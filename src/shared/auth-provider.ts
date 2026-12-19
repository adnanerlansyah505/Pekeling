/**
 * Public, serialisable description of the configured auth provider.
 *
 * It is safe to send to the browser: it never contains API keys, service
 * accounts, or other secrets. Client components use it to decide which
 * sign-in strategies they can offer without hardcoding a provider name.
 */

export type AuthMode = 'server' | 'client' | 'redirect';

/**
 * Registered identity-provider ids. Keep this list in sync with the adapter
 * registry; the registry's `satisfies` clause fails the typecheck when an id
 * has no adapter. It lives in `shared` so the boot check (instrumentation) can
 * validate `AUTH_PROVIDER` without importing Node-only code into the edge
 * bundle.
 */
export const AUTH_PROVIDER_IDS = ['local'] as const;

export type AuthProviderId = (typeof AUTH_PROVIDER_IDS)[number];

export interface AuthCapabilities {
  /** Phone + OTP sign-in is available. */
  otp: boolean;
  /** Phone + password sign-in is available. */
  password: boolean;
  /** Password reset through a phone OTP is available. */
  passwordReset: boolean;
  /** New accounts can be created. */
  registration: boolean;
}

export interface AuthClientStrategy {
  /** Client-side adapter identifier, e.g. `firebase`. */
  strategy: string;
  /** Public configuration only (Firebase apiKey, authDomain, ...). */
  config: Record<string, string>;
}

export interface AuthPublicConfig {
  provider: string;
  mode: AuthMode;
  capabilities: AuthCapabilities;
  /** Present when the provider requires a browser SDK (mode `client`). */
  client: AuthClientStrategy | null;
}
