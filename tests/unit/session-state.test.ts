import { describe, expect, it } from 'vitest';
import {
  deriveSessionState,
  LAST_KNOWN_WINDOW_MS,
  LIVE_WINDOW_MS,
  SESSION_CAP_MS,
  toVendorStatus,
} from '@/server/modules/selling-sessions/domain';

const NOW = new Date('2026-01-01T12:00:00.000Z');

function session(overrides: Partial<Parameters<typeof deriveSessionState>[0]> = {}) {
  return {
    startedAt: new Date(NOW.getTime() - 60 * 60 * 1000),
    lastPingAt: new Date(NOW.getTime() - 30 * 1000),
    endedAt: null,
    expectedCloseAt: new Date(NOW.getTime() + 60 * 60 * 1000),
    ...overrides,
  };
}

describe('deriveSessionState', () => {
  it('marks a ping younger than 2 minutes as live', () => {
    const result = deriveSessionState(session(), NOW);
    expect(result.state).toBe('live');
    expect(result.ageSeconds).toBe(30);
  });

  it('marks a ping older than 2 minutes as last known', () => {
    const result = deriveSessionState(
      session({ lastPingAt: new Date(NOW.getTime() - LIVE_WINDOW_MS - 1000) }),
      NOW,
    );
    expect(result.state).toBe('last_known');
  });

  it('marks a ping older than 15 minutes as inactive', () => {
    const result = deriveSessionState(
      session({ lastPingAt: new Date(NOW.getTime() - LAST_KNOWN_WINDOW_MS - 1000) }),
      NOW,
    );
    expect(result.state).toBe('inactive');
  });

  it('closes a session that was ended manually', () => {
    expect(
      deriveSessionState(session({ endedAt: new Date(NOW.getTime() - 5000) }), NOW).state,
    ).toBe('closed');
  });

  it('closes a session past its expected close time', () => {
    expect(
      deriveSessionState(session({ expectedCloseAt: new Date(NOW.getTime() - 1) }), NOW).state,
    ).toBe('closed');
  });

  it('closes a session at the 18 hour cap', () => {
    const result = deriveSessionState(
      session({
        startedAt: new Date(NOW.getTime() - SESSION_CAP_MS),
        lastPingAt: NOW,
      }),
      NOW,
    );
    expect(result.state).toBe('closed');
  });

  it('never returns a negative age', () => {
    const result = deriveSessionState(
      session({ lastPingAt: new Date(NOW.getTime() + 5000) }),
      NOW,
    );
    expect(result.ageSeconds).toBe(0);
  });
});

describe('toVendorStatus', () => {
  it('maps only live to fresh', () => {
    expect(toVendorStatus('live')).toBe('fresh');
    expect(toVendorStatus('last_known')).toBe('stale');
    expect(toVendorStatus('inactive')).toBe('stale');
    expect(toVendorStatus('closed')).toBe('stale');
  });
});
