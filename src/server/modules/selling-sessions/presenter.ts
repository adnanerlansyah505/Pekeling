import type { SessionState } from './domain';
import type { SessionSummary } from './repository';

export function sessionStateLabel(state: SessionState): string {
  switch (state) {
    case 'live':
      return 'LIVE';
    case 'last_known':
      return 'LAST KNOWN';
    case 'inactive':
      return 'INACTIVE';
    case 'closed':
      return 'CLOSED';
  }
}

export function freshnessLabel(session: SessionSummary): string {
  if (session.ageSeconds < 60) return `${session.ageSeconds} dtk lalu`;
  return `${Math.round(session.ageSeconds / 60)} mnt lalu`;
}
