/**
 * Session freshness — pure domain logic.
 *
 * The database never stores LIVE / LAST KNOWN / INACTIVE. It stores the raw
 * timestamps and this function derives the label at read time, so a stale ping
 * can never be shown as LIVE (PRD §6.2, BR2/BR9).
 */

export type SessionState = 'live' | 'last_known' | 'inactive' | 'closed';
export type PositionMode = 'auto' | 'manual';
export type MovementState = 'moving' | 'stopped' | 'unknown';

export interface SessionTiming {
  startedAt: Date;
  lastPingAt: Date;
  endedAt?: Date | null;
  expectedCloseAt?: Date | null;
}

export interface SessionFreshness {
  state: SessionState;
  ageSeconds: number;
}

/** A ping younger than this is LIVE (§6.2). */
export const LIVE_WINDOW_MS = 2 * 60 * 1000;

/** After the live window, a ping is LAST KNOWN until this age. */
export const LAST_KNOWN_WINDOW_MS = 15 * 60 * 1000;

/** Hard session cap (product decision: 18 hours). */
export const SESSION_CAP_MS = 18 * 60 * 60 * 1000;

function ageSeconds(lastPingAt: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - lastPingAt.getTime()) / 1000));
}

export function deriveSessionState(
  session: SessionTiming,
  now: Date = new Date(),
): SessionFreshness {
  const age = ageSeconds(session.lastPingAt, now);

  if (session.endedAt) return { state: 'closed', ageSeconds: age };
  if (session.expectedCloseAt && now.getTime() >= session.expectedCloseAt.getTime()) {
    return { state: 'closed', ageSeconds: age };
  }
  if (now.getTime() - session.startedAt.getTime() >= SESSION_CAP_MS) {
    return { state: 'closed', ageSeconds: age };
  }

  if (age * 1000 <= LIVE_WINDOW_MS) return { state: 'live', ageSeconds: age };
  if (age * 1000 <= LAST_KNOWN_WINDOW_MS) return { state: 'last_known', ageSeconds: age };
  return { state: 'inactive', ageSeconds: age };
}

/** Map the domain state to the coarse status the existing map UI renders. */
export function toVendorStatus(state: SessionState): 'fresh' | 'stale' {
  return state === 'live' ? 'fresh' : 'stale';
}

export const MOVING_SPEED_MPS = 1.0;
export const STOPPED_SPEED_MPS = 0.5;
export const AUTO_FOLLOW_MAX_ACCURACY_M = 100;
export const AUTO_FOLLOW_MIN_MOVE_M = 10;

export interface MovementInput {
  previousLatitude: number;
  previousLongitude: number;
  previousRecordedAt: Date;
  nextLatitude: number;
  nextLongitude: number;
  nextRecordedAt: Date;
  speedMps?: number | null;
  accuracyM?: number | null;
  previousMovement: MovementState;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function haversineMeters(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  const earthRadiusM = 6_371_000;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function computeMovement(input: MovementInput): MovementState {
  const accuracy = typeof input.accuracyM === 'number' ? input.accuracyM : null;
  const speed = typeof input.speedMps === 'number' && Number.isFinite(input.speedMps) ? input.speedMps : null;

  if (speed !== null) {
    if (speed >= MOVING_SPEED_MPS) return 'moving';
    if (speed <= STOPPED_SPEED_MPS) return 'stopped';
    return input.previousMovement === 'unknown' ? 'stopped' : input.previousMovement;
  }

  // Without speed, distance over time is unreliable when GPS accuracy is poor.
  if (accuracy !== null && accuracy > 150) {
    return input.previousMovement;
  }

  const elapsedSeconds = Math.max(0, (input.nextRecordedAt.getTime() - input.previousRecordedAt.getTime()) / 1000);
  if (elapsedSeconds < 5) return input.previousMovement;

  const distance = haversineMeters(
    { latitude: input.previousLatitude, longitude: input.previousLongitude },
    { latitude: input.nextLatitude, longitude: input.nextLongitude },
  );
  const derivedSpeed = distance / elapsedSeconds;

  if (derivedSpeed >= MOVING_SPEED_MPS) return 'moving';
  if (derivedSpeed <= STOPPED_SPEED_MPS) return 'stopped';
  return input.previousMovement === 'unknown' ? 'stopped' : input.previousMovement;
}

export function shouldAutoUpdatePosition(input: {
  accuracyM?: number | null;
  previousLatitude: number;
  previousLongitude: number;
  nextLatitude: number;
  nextLongitude: number;
}): boolean {
  const accuracy = typeof input.accuracyM === 'number' ? input.accuracyM : null;
  if (accuracy !== null && accuracy > AUTO_FOLLOW_MAX_ACCURACY_M) return false;

  const distance = haversineMeters(
    { latitude: input.previousLatitude, longitude: input.previousLongitude },
    { latitude: input.nextLatitude, longitude: input.nextLongitude },
  );
  return distance >= AUTO_FOLLOW_MIN_MOVE_M;
}
