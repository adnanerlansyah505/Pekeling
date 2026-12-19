import { describe, expect, it } from 'vitest';
import {
  directionsUrl,
  distanceMeters,
  isWithinIndonesia,
  PILOT_CENTER,
} from '@/platform/map';

describe('map distance', () => {
  it('measures zero distance for the same point', () => {
    expect(distanceMeters(PILOT_CENTER, PILOT_CENTER)).toBeCloseTo(0, 6);
  });

  it('measures a short walk from the pilot centre', () => {
    const near = { latitude: PILOT_CENTER.latitude + 0.005, longitude: PILOT_CENTER.longitude };
    expect(distanceMeters(PILOT_CENTER, near)).toBeGreaterThan(500);
    expect(distanceMeters(PILOT_CENTER, near)).toBeLessThan(600);
  });
});

describe('Indonesia bounds', () => {
  it('accepts Karanganyar', () => {
    expect(isWithinIndonesia({ latitude: -7.6103, longitude: 110.9038 })).toBe(true);
  });

  it('rejects an IP-based fallback far outside Indonesia', () => {
    expect(isWithinIndonesia({ latitude: 37.7749, longitude: -122.4194 })).toBe(false);
  });
});

describe('directions link', () => {
  it('uses the Maps URLs API so Google Maps fills the destination', () => {
    const url = new URL(
      directionsUrl({ latitude: -6.2567392, longitude: 107.1542338 }),
    );

    expect(url.origin).toBe('https://www.google.com');
    expect(url.pathname).toBe('/maps/dir/');
    expect(url.searchParams.get('api')).toBe('1');
    expect(url.searchParams.get('destination')).toBe('-6.2567392,107.1542338');
    expect(url.searchParams.get('travelmode')).toBe('walking');
  });
});
