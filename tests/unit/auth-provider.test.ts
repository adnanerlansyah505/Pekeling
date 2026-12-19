import { describe, expect, it } from 'vitest';
import {
  listAuthProviders,
  resolveAuthProvider,
} from '@/server/modules/auth/providers';
import { AUTH_PROVIDER_IDS } from '@/shared/auth-provider';

describe('auth provider registry', () => {
  it('lists every registered provider id', () => {
    expect([...listAuthProviders()]).toEqual([...AUTH_PROVIDER_IDS]);
  });

  it('resolves the local provider without reading the environment', () => {
    const provider = resolveAuthProvider('local');

    expect(provider.id).toBe('local');
    expect(provider.mode).toBe('server');
    expect(provider.capabilities).toEqual({
      otp: true,
      password: true,
      passwordReset: true,
      registration: true,
    });
    expect(typeof provider.startChallenge).toBe('function');
    expect(typeof provider.verifyChallenge).toBe('function');
  });

  it('rejects an unknown provider with the available options', () => {
    expect(() => resolveAuthProvider('firebase')).toThrow(
      /AUTH_PROVIDER "firebase" belum terdaftar.*local/,
    );
  });

  it('rejects an invalid provider slug', () => {
    expect(() => resolveAuthProvider('Not A Slug')).toThrow(/bukan slug yang valid/);
  });
});
