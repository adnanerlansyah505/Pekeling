import {
  AUTH_PROVIDER_IDS,
  type AuthProviderId,
  type AuthPublicConfig,
} from '@/shared/auth-provider';
import { createLocalProvider } from './local';
import type { AuthProvider } from './types';

/**
 * Provider registry. Adding an identity provider is one adapter module plus one
 * entry here — the environment schema, routes and UI do not change.
 *
 * `satisfies` makes the typecheck fail when `AUTH_PROVIDER_IDS` gains an id
 * without an adapter (or vice versa).
 */
const registry = {
  local: createLocalProvider,
} satisfies Record<AuthProviderId, () => AuthProvider>;

type ProviderFactory = (typeof registry)[AuthProviderId];

let cached: { id: string; provider: AuthProvider } | null = null;

const SLUG = /^[a-z][a-z0-9-]*$/;

/** Reads the configured slug without forcing the full env (safe at build time). */
export function getAuthProviderId(): string {
  const value = (process.env.AUTH_PROVIDER ?? 'local').trim().toLowerCase();
  return value || 'local';
}

export function listAuthProviders(): readonly AuthProviderId[] {
  return AUTH_PROVIDER_IDS;
}

/**
 * Resolves the provider by id. Passing an explicit id is useful for tests and
 * avoids reading the environment.
 */
export function resolveAuthProvider(id: string = getAuthProviderId()): AuthProvider {
  const providerId = id.trim().toLowerCase();

  if (!SLUG.test(providerId)) {
    throw new Error(`AUTH_PROVIDER "${providerId}" bukan slug yang valid (contoh: local).`);
  }

  if (cached?.id === providerId) return cached.provider;

  if (!AUTH_PROVIDER_IDS.includes(providerId as AuthProviderId)) {
    throw new Error(
      `AUTH_PROVIDER "${providerId}" belum terdaftar. Tersedia: ${listAuthProviders().join(', ')}.`,
    );
  }

  const factory: ProviderFactory = registry[providerId as AuthProviderId];

  const provider = factory();
  cached = { id: providerId, provider };
  return provider;
}

/** Boot-time check so a typo fails fast instead of on the first login. */
export function assertAuthProvider(): void {
  resolveAuthProvider();
}

/** Provider info the browser may see. Never includes secrets. */
export function getPublicAuthConfig(): AuthPublicConfig {
  const provider = resolveAuthProvider();

  return {
    provider: provider.id,
    mode: provider.mode,
    capabilities: provider.capabilities,
    client: provider.client ?? null,
  };
}

export type { AuthProvider } from './types';
