/**
 * Map configuration.
 *
 * MapLibre GL JS + OpenFreeMap: no API key, no quota, no vendor lock-in
 * (PRD D6). The map itself is not part of the auth boilerplate — this module
 * exists so the style URL and pilot centre live in one place when the map
 * lands.
 */

export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL ?? 'https://tiles.openfreemap.org/styles/liberty';

/**
 * Free raster tiles for the lightweight Leaflet picker: no API key, no WebGL,
 * and no quota. Attribution is mandatory and rendered by Leaflet.
 */
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Cikarang Utara, Kabupaten Bekasi — the pilot area (PRD §4.1). */
export const PILOT_CENTER = {
  latitude: -6.2576,
  longitude: 107.1525,
} as const;

export const PILOT_ZOOM = 13.5;

/** Default search radius for the nearby-vendors query, in metres. */
export const DEFAULT_RADIUS_METERS = 2000;

/** Picker starts zoomed out so any Indonesian location is reachable by panning. */
export const AREA_PICKER_ZOOM = 5;
export const AREA_PIN_ZOOM = 13.5;

export interface MapPoint {
  latitude: number;
  longitude: number;
}

/** Rough Indonesia bounds, used to reject clearly broken device/IP geolocation. */
export function isWithinIndonesia(point: MapPoint): boolean {
  return (
    point.latitude >= -11.5 &&
    point.latitude <= 6.5 &&
    point.longitude >= 95 &&
    point.longitude <= 141
  );
}

const EARTH_RADIUS_METERS = 6_371_000;

/** Great-circle distance in metres — no paid distance-matrix API needed. */
export function distanceMeters(from: MapPoint, to: MapPoint): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = toRadians(to.latitude - from.latitude);
  const deltaLongitude = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(deltaLongitude / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Opens turn-by-turn directions in Google Maps. Pekeling does not provide its
 * own routing (PRD D7) — a deep link keeps the app free and avoids a routing
 * quota.
 */
export function directionsUrl(destination: { latitude: number; longitude: number }): string {
  // Google Maps ignores `destination` unless the URL declares the Maps URLs
  // API (`api=1`); without it the directions form opens empty.
  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.latitude},${destination.longitude}`,
    travelmode: 'walking',
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
