/**
 * Tiny, failure-tolerant localStorage wrapper.
 *
 * Safari in private mode and some in-app webviews throw on write. Every helper
 * here degrades to "no persistence" instead of breaking the page.
 */

const PREFIX = 'pekeling:';

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable — non-fatal.
  }
}

export function remove(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // Ignore.
  }
}
