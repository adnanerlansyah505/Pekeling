import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAuthDraft,
  patchAuthDraft,
  readAuthDraft,
} from '@/lib/auth-flow';

const STORAGE_KEY = 'pekeling.auth-flow.v1';

class MemoryStorage implements Storage {
  private readonly data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  clear(): void {
    this.data.clear();
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

const storage = new MemoryStorage();
const globalWindow = globalThis as unknown as {
  window?: { sessionStorage: Storage };
};

describe('auth draft storage', () => {
  beforeEach(() => {
    storage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    globalWindow.window = { sessionStorage: storage };
  });

  afterEach(() => {
    vi.useRealTimers();
    delete globalWindow.window;
  });

  it('stores and reads a draft', () => {
    patchAuthDraft({ phone: '+6281234567890', name: 'Asep' });

    expect(readAuthDraft()).toMatchObject({
      phone: '+6281234567890',
      name: 'Asep',
    });
  });

  it('merges patches and removes a stale code when set to undefined', () => {
    patchAuthDraft({ phone: '+6281234567890', name: 'Asep', code: '123456' });
    patchAuthDraft({ code: undefined });

    const draft = readAuthDraft();
    expect(draft?.phone).toBe('+6281234567890');
    expect(draft?.name).toBe('Asep');
    expect(draft).not.toHaveProperty('code');
  });

  it('expires after ten minutes and clears storage', () => {
    patchAuthDraft({ phone: '+6281234567890' });

    vi.advanceTimersByTime(10 * 60 * 1000 + 1);

    expect(readAuthDraft()).toBeNull();
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('discards malformed data', () => {
    storage.setItem(STORAGE_KEY, '{not-json');

    expect(readAuthDraft()).toBeNull();
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('clears the draft explicitly', () => {
    patchAuthDraft({ phone: '+6281234567890' });
    clearAuthDraft();

    expect(readAuthDraft()).toBeNull();
  });
});
