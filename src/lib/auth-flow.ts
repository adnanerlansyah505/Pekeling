/**
 * Short-lived draft shared by the multi-step auth screens (register, reset).
 *
 * `sessionStorage` is per-tab and cleared when the tab closes. The data never
 * leaves the browser and is deleted as soon as the flow completes.
 */

const STORAGE_KEY = 'pekeling.auth-flow.v1';
const TTL_MS = 10 * 60 * 1000;

export interface AuthDraft {
  phone?: string;
  name?: string;
  code?: string;
  updatedAt: number;
}

export type AuthDraftPatch = Partial<Pick<AuthDraft, 'phone' | 'name' | 'code'>>;

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function readAuthDraft(): AuthDraft | null {
  const raw = storage()?.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as AuthDraft;

    if (!parsed || typeof parsed.updatedAt !== 'number') {
      clearAuthDraft();
      return null;
    }

    if (Date.now() - parsed.updatedAt > TTL_MS) {
      clearAuthDraft();
      return null;
    }

    return parsed;
  } catch {
    clearAuthDraft();
    return null;
  }
}

export function patchAuthDraft(patch: AuthDraftPatch): AuthDraft {
  const next: AuthDraft = {
    ...(readAuthDraft() ?? {}),
    ...patch,
    updatedAt: Date.now(),
  };

  // Drop keys explicitly set to undefined so an old code cannot leak into a
  // different flow.
  for (const key of Object.keys(next) as Array<keyof AuthDraft>) {
    if (next[key] === undefined) delete next[key];
  }

  storage()?.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearAuthDraft(): void {
  storage()?.removeItem(STORAGE_KEY);
}
