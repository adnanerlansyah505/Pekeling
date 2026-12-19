import { describe, expect, it } from 'vitest';
import { computeMovement, shouldAutoUpdatePosition } from '@/server/modules/selling-sessions/domain';

describe('computeMovement', () => {
  const base = {
    previousLatitude: -6.2,
    previousLongitude: 106.8,
    previousRecordedAt: new Date('2026-01-01T00:00:00Z'),
    nextLatitude: -6.2,
    nextLongitude: 106.8,
    nextRecordedAt: new Date('2026-01-01T00:00:30Z'),
    previousMovement: 'unknown' as const,
  };

  it('returns moving when speed is high', () => {
    expect(computeMovement({ ...base, speedMps: 1.4, accuracyM: 20 })).toBe('moving');
  });

  it('returns stopped when speed is low', () => {
    expect(computeMovement({ ...base, speedMps: 0.2, accuracyM: 20 })).toBe('stopped');
  });

  it('keeps previous state in hysteresis band', () => {
    expect(computeMovement({ ...base, speedMps: 0.8, accuracyM: 20, previousMovement: 'moving' })).toBe('moving');
    expect(computeMovement({ ...base, speedMps: 0.8, accuracyM: 20, previousMovement: 'stopped' })).toBe('stopped');
  });

  it('uses distance when speed is unavailable', () => {
    expect(
      computeMovement({
        ...base,
        nextLatitude: -6.199,
        nextLongitude: 106.8,
        accuracyM: 20,
        speedMps: null,
      }),
    ).toBe('moving');
  });
});

describe('shouldAutoUpdatePosition', () => {
  it('rejects poor accuracy', () => {
    expect(
      shouldAutoUpdatePosition({
        accuracyM: 200,
        previousLatitude: -6.2,
        previousLongitude: 106.8,
        nextLatitude: -6.199,
        nextLongitude: 106.8,
      }),
    ).toBe(false);
  });

  it('rejects tiny movement', () => {
    expect(
      shouldAutoUpdatePosition({
        accuracyM: 20,
        previousLatitude: -6.2,
        previousLongitude: 106.8,
        nextLatitude: -6.20001,
        nextLongitude: 106.8,
      }),
    ).toBe(false);
  });

  it('accepts meaningful movement with good accuracy', () => {
    expect(
      shouldAutoUpdatePosition({
        accuracyM: 20,
        previousLatitude: -6.2,
        previousLongitude: 106.8,
        nextLatitude: -6.1995,
        nextLongitude: 106.8,
      }),
    ).toBe(true);
  });
});
