/**
 * Geolocation helpers.
 *
 * PRD §6: tracking is bounded. Customers only ever see a vendor's current
 * position, never a trail, and the app only reads location while it is in the
 * foreground. `watchPosition` below enforces the foreground part by pausing
 * itself when the document is hidden.
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy: number;
  speed: number | null;
  timestamp: number;
}

export type LocationErrorCode = 'unsupported' | 'denied' | 'unavailable' | 'timeout';

export class LocationError extends Error {
  readonly code: LocationErrorCode;

  constructor(code: LocationErrorCode, message: string) {
    super(message);
    this.name = 'LocationError';
    this.code = code;
  }
}

const MESSAGES: Record<LocationErrorCode, string> = {
  unsupported: 'Perangkat ini tidak mendukung layanan lokasi.',
  denied: 'Izin lokasi ditolak. Aktifkan lewat pengaturan browser.',
  unavailable: 'Lokasi tidak tersedia saat ini. Coba lagi sebentar lagi.',
  timeout: 'Pencarian lokasi memakan waktu terlalu lama.',
};

export function isGeolocationSupported(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

function mapPosition(position: GeolocationPosition): Coordinates {
  const speed = position.coords.speed;
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    speed: typeof speed === 'number' && Number.isFinite(speed) && speed >= 0 ? speed : null,
    timestamp: position.timestamp,
  };
}

function hasFiniteCoordinates(point: Coordinates): boolean {
  return Number.isFinite(point.latitude) && Number.isFinite(point.longitude);
}

function mapError(error: GeolocationPositionError): LocationError {
  const code: LocationErrorCode =
    error.code === error.PERMISSION_DENIED
      ? 'denied'
      : error.code === error.TIMEOUT
        ? 'timeout'
        : 'unavailable';

  return new LocationError(code, MESSAGES[code]);
}

const DEFAULT_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 20_000,
  // A cached fix can be completely stale; always ask for a fresh reading.
  maximumAge: 0,
};

export function getCurrentPosition(
  options: PositionOptions = DEFAULT_OPTIONS,
): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new LocationError('unsupported', MESSAGES.unsupported));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates = mapPosition(position);
        if (!hasFiniteCoordinates(coordinates)) {
          reject(new LocationError('unavailable', MESSAGES.unavailable));
          return;
        }
        resolve(coordinates);
      },
      (error) => reject(mapError(error)),
      options,
    );
  });
}

/**
 * Watches position while the tab is visible. Returns a cleanup function.
 *
 * The subscription is dropped when the document becomes hidden and restored
 * when it comes back, so we never track a user in the background.
 */
export function watchPosition(
  onUpdate: (coordinates: Coordinates) => void,
  onError?: (error: LocationError) => void,
  options: PositionOptions = DEFAULT_OPTIONS,
): () => void {
  if (!isGeolocationSupported()) {
    onError?.(new LocationError('unsupported', MESSAGES.unsupported));
    return () => {};
  }

  let watchId: number | null = null;

  const start = () => {
    if (watchId !== null) return;
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const coordinates = mapPosition(position);
        if (hasFiniteCoordinates(coordinates)) onUpdate(coordinates);
        else onError?.(new LocationError('unavailable', MESSAGES.unavailable));
      },
      (error) => onError?.(mapError(error)),
      options,
    );
  };

  const stop = () => {
    if (watchId === null) return;
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  };

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') start();
    else stop();
  };

  start();
  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    stop();
  };
}
