/**
 * Vendor catalog rules.
 *
 * Radius limits mirror the search UI (`RADIUS_OPTIONS`) and the PRD's 1–5 km
 * range. Coordinates sent to the browser are rounded to ~11 m (4 decimals) so a
 * vendor's position is never exposed with survey-grade precision.
 */

export const DEFAULT_NEARBY_RADIUS_METERS = 2000;
export const MIN_NEARBY_RADIUS_METERS = 500;
export const MAX_NEARBY_RADIUS_METERS = 5000;
export const MAX_NEARBY_RESULTS = 50;

export function clampRadius(radiusMeters?: number | null): number {
  if (!Number.isFinite(radiusMeters ?? NaN)) return DEFAULT_NEARBY_RADIUS_METERS;
  return Math.min(
    MAX_NEARBY_RADIUS_METERS,
    Math.max(MIN_NEARBY_RADIUS_METERS, Math.round(radiusMeters as number)),
  );
}

/** Round a coordinate for public display (privacy, PRD §6.2). */
export function roundCoordinate(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}
