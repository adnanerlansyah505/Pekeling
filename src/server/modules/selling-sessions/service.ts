/**
 * Selling sessions application service.
 */
import { ApiError } from '@/server/http/errors';
import { distanceMeters, isWithinIndonesia } from '@/platform/map';
import { formatRupiah } from '@/shared/money';
import { todayWib, wibDayBounds } from '@/shared/format';
import type { SellingSessionDto, SellingSessionSummaryDto } from '@/shared/selling-session';
import { findVendorByUserId } from '@/server/modules/vendors/repository';
import { salesSummaryForRange } from '@/server/modules/sales/repository';
import {
  SESSION_CAP_MS,
  computeMovement,
  shouldAutoUpdatePosition,
} from './domain';
import * as repo from './repository';

export type { SessionSummary } from './repository';

const MAX_ACCURACY_M = 500;
const MAX_PIN_DISTANCE_M = 3000;

function toDto(row: repo.SessionSummary): SellingSessionDto {
  return {
    id: row.sessionId,
    state: row.state,
    ageSeconds: row.ageSeconds,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracyM: row.accuracyM,
    areaRadiusM: row.areaRadiusM,
    landmark: row.landmark,
    startedAt: row.startedAt.toISOString(),
    lastPingAt: row.lastPingAt.toISOString(),
    expectedCloseAt: row.expectedCloseAt?.toISOString() ?? null,
    endedAt: row.endedAt?.toISOString() ?? null,
    positionMode: row.positionMode,
    movement: row.movement,
  };
}

async function requireApprovedVendor(userId: string) {
  const vendor = await findVendorByUserId(userId);
  if (!vendor) {
    throw new ApiError('NOT_FOUND', 'Profil usaha belum ditemukan. Lengkapi pendaftaran usaha dulu.');
  }
  if (vendor.status !== 'approved') {
    throw new ApiError('FORBIDDEN', 'Profil usaha harus disetujui sebelum mulai jualan.');
  }
  return vendor;
}

function validateCoordinates(
  input: { latitude: number; longitude: number; accuracyM?: number | null },
  options?: { requireGoodAccuracy?: boolean },
) {
  if (!Number.isFinite(input.latitude) || !Number.isFinite(input.longitude)) {
    throw new ApiError('VALIDATION_ERROR', 'Lokasi tidak valid.');
  }
  if (!isWithinIndonesia({ latitude: input.latitude, longitude: input.longitude })) {
    throw new ApiError('BAD_REQUEST', 'Lokasi harus berada di Indonesia.');
  }
  if (options?.requireGoodAccuracy !== false && typeof input.accuracyM === 'number' && input.accuracyM > MAX_ACCURACY_M) {
    throw new ApiError('BAD_REQUEST', `Akurasi GPS belum cukup bagus (${Math.round(input.accuracyM)} m). Coba lagi sampai maksimal ${MAX_ACCURACY_M} m.`);
  }
}

function validatePinDistance(target: { latitude: number; longitude: number }, device: { latitude: number; longitude: number }) {
  if (!isWithinIndonesia(device)) {
    throw new ApiError('BAD_REQUEST', 'Lokasi perangkat harus berada di Indonesia.');
  }
  const distance = distanceMeters(target, device);
  if (distance > MAX_PIN_DISTANCE_M) {
    throw new ApiError('BAD_REQUEST', `Titik jualan terlalu jauh dari lokasi perangkat (${Math.round(distance)} m). Maksimal ${MAX_PIN_DISTANCE_M} m.`);
  }
}

async function getTodaySales(vendorId: string) {
  const range = wibDayBounds(todayWib());
  const summary = await salesSummaryForRange(vendorId, range);
  const revenue = Number(summary.total) || 0;
  return {
    todayRevenue: revenue,
    todayRevenueLabel: formatRupiah(revenue),
    todayTransactionCount: summary.count,
    todayQuantityTotal: summary.quantity,
  };
}

async function autoCloseIfExpired(session: repo.SessionSummary | null): Promise<repo.SessionSummary | null> {
  if (!session || session.endedAt) return session;
  if (session.state !== 'closed') return session;

  const reason = session.expectedCloseAt && Date.now() >= session.expectedCloseAt.getTime()
    ? 'auto_close'
    : Date.now() - session.startedAt.getTime() >= SESSION_CAP_MS
      ? 'cap_12h'
      : 'system';

  await repo.endSession({ sessionId: session.sessionId, reason });
  return repo.findSessionById(session.sessionId);
}

export async function getCurrentSessionSummary(userId: string): Promise<SellingSessionSummaryDto | null> {
  const vendor = await findVendorByUserId(userId);
  if (!vendor) return null;

  let session = await repo.findOpenSessionByVendor(vendor.vendorId);
  session = await autoCloseIfExpired(session);

  if (session && session.state === 'closed') {
    session = null;
  }

  const sales = await getTodaySales(vendor.vendorId);
  return {
    active: session ? toDto(session) : null,
    ...sales,
  };
}

export async function getCurrentSessionForVendor(vendorId: string) {
  const session = await autoCloseIfExpired(await repo.findOpenSessionByVendor(vendorId));
  if (!session || session.state === 'closed') return null;
  return session;
}

export async function startSessionForUser(userId: string, input: {
  latitude: number;
  longitude: number;
  deviceLatitude: number;
  deviceLongitude: number;
  accuracyM?: number | null;
  areaRadiusM?: number | null;
  landmark?: string | null;
}) {
  const vendor = await requireApprovedVendor(userId);

  validateCoordinates(input);
  validatePinDistance(
    { latitude: input.latitude, longitude: input.longitude },
    { latitude: input.deviceLatitude, longitude: input.deviceLongitude },
  );

  let existing = await repo.findOpenSessionByVendor(vendor.vendorId);
  existing = await autoCloseIfExpired(existing);
  if (existing && existing.state !== 'closed') {
    const sales = await getTodaySales(vendor.vendorId);
    return { session: toDto(existing), ...sales, resumed: true };
  }

  const sessionId = await repo.startSession({
    vendorId: vendor.vendorId,
    latitude: input.latitude,
    longitude: input.longitude,
    accuracyM: input.accuracyM ?? null,
    areaRadiusM: input.areaRadiusM ?? 250,
    landmark: input.landmark ?? null,
    expectedCloseAt: new Date(Date.now() + SESSION_CAP_MS),
  });

  const session = await repo.findSessionById(sessionId);
  if (!session) throw new ApiError('INTERNAL_ERROR');

  const sales = await getTodaySales(vendor.vendorId);
  return { session: toDto(session), ...sales, resumed: false };
}

export async function recordPingForUser(userId: string, sessionId: string, input: {
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  batteryLevel?: number | null;
  speedMps?: number | null;
}) {
  const vendor = await requireApprovedVendor(userId);
  const session = await repo.findSessionById(sessionId);
  if (!session || session.vendorId !== vendor.vendorId) throw new ApiError('NOT_FOUND', 'Sesi jualan tidak ditemukan.');
  if (session.endedAt || session.state === 'closed') {
    await autoCloseIfExpired(session);
    throw new ApiError('BAD_REQUEST', 'Sesi jualan sudah berakhir.');
  }

  validateCoordinates(input, { requireGoodAccuracy: false });

  const recordedAt = new Date();
  const movement = computeMovement({
    previousLatitude: session.latitude,
    previousLongitude: session.longitude,
    previousRecordedAt: session.lastPingAt,
    nextLatitude: input.latitude,
    nextLongitude: input.longitude,
    nextRecordedAt: recordedAt,
    speedMps: input.speedMps ?? null,
    accuracyM: input.accuracyM ?? null,
    previousMovement: session.movement,
  });

  const updatePosition =
    session.positionMode === 'auto' &&
    shouldAutoUpdatePosition({
      accuracyM: input.accuracyM ?? null,
      previousLatitude: session.latitude,
      previousLongitude: session.longitude,
      nextLatitude: input.latitude,
      nextLongitude: input.longitude,
    });

  await repo.recordPing({
    sessionId,
    latitude: input.latitude,
    longitude: input.longitude,
    accuracyM: input.accuracyM ?? null,
    batteryLevel: input.batteryLevel ?? null,
    movement,
    speedMps: input.speedMps ?? null,
    updatePosition,
  });

  const updated = await repo.findSessionById(sessionId);
  if (!updated) throw new ApiError('NOT_FOUND', 'Sesi jualan tidak ditemukan.');
  return { session: toDto(updated) };
}


export async function enableAutoFollowForUser(userId: string, sessionId: string, input: {
  latitude: number;
  longitude: number;
  accuracyM?: number | null;
  speedMps?: number | null;
}) {
  const vendor = await requireApprovedVendor(userId);
  const session = await repo.findSessionById(sessionId);
  if (!session || session.vendorId !== vendor.vendorId) throw new ApiError('NOT_FOUND', 'Sesi jualan tidak ditemukan.');
  if (session.endedAt || session.state === 'closed') throw new ApiError('BAD_REQUEST', 'Sesi jualan sudah berakhir.');

  validateCoordinates(input);

  const movement = computeMovement({
    previousLatitude: session.latitude,
    previousLongitude: session.longitude,
    previousRecordedAt: session.lastPingAt,
    nextLatitude: input.latitude,
    nextLongitude: input.longitude,
    nextRecordedAt: new Date(),
    speedMps: input.speedMps ?? null,
    accuracyM: input.accuracyM ?? null,
    previousMovement: session.movement,
  });

  const ok = await repo.enableAutoFollow({
    sessionId,
    latitude: input.latitude,
    longitude: input.longitude,
    accuracyM: input.accuracyM ?? null,
    movement,
    speedMps: input.speedMps ?? null,
  });
  if (!ok) throw new ApiError('BAD_REQUEST', 'Sesi jualan sudah berakhir.');

  const updated = await repo.findSessionById(sessionId);
  if (!updated) throw new ApiError('NOT_FOUND', 'Sesi jualan tidak ditemukan.');
  return { session: toDto(updated) };
}

export async function moveSessionForUser(userId: string, sessionId: string, input: {
  latitude: number;
  longitude: number;
  deviceLatitude: number;
  deviceLongitude: number;
  accuracyM?: number | null;
  areaRadiusM?: number | null;
  landmark?: string | null;
}) {
  const vendor = await requireApprovedVendor(userId);
  const session = await repo.findSessionById(sessionId);
  if (!session || session.vendorId !== vendor.vendorId) throw new ApiError('NOT_FOUND', 'Sesi jualan tidak ditemukan.');
  if (session.endedAt || session.state === 'closed') throw new ApiError('BAD_REQUEST', 'Sesi jualan sudah berakhir.');

  validateCoordinates(input);
  validatePinDistance(
    { latitude: input.latitude, longitude: input.longitude },
    { latitude: input.deviceLatitude, longitude: input.deviceLongitude },
  );

  const ok = await repo.updateSessionLocation({
    sessionId,
    latitude: input.latitude,
    longitude: input.longitude,
    accuracyM: input.accuracyM ?? null,
    areaRadiusM: input.areaRadiusM ?? 250,
    landmark: input.landmark ?? null,
  });
  if (!ok) throw new ApiError('BAD_REQUEST', 'Sesi jualan sudah berakhir.');

  const updated = await repo.findSessionById(sessionId);
  if (!updated) throw new ApiError('NOT_FOUND', 'Sesi jualan tidak ditemukan.');
  return { session: toDto(updated) };
}

export async function closeSessionForUser(userId: string, sessionId: string) {
  const vendor = await requireApprovedVendor(userId);
  const session = await repo.findSessionById(sessionId);
  if (!session || session.vendorId !== vendor.vendorId) throw new ApiError('NOT_FOUND', 'Sesi jualan tidak ditemukan.');

  if (!session.endedAt && session.state !== 'closed') {
    await repo.endSession({ sessionId, reason: 'manual' });
  } else if (!session.endedAt) {
    await repo.endSession({ sessionId, reason: 'system' });
  }

  const closed = await repo.findSessionById(sessionId);
  const sales = await getTodaySales(vendor.vendorId);
  return {
    session: closed ? toDto(closed) : null,
    ...sales,
  };
}

export async function nearby(input: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
}) {
  return repo.nearby(input);
}

export async function findOpenSessionByVendor(vendorId: string) {
  return repo.findOpenSessionByVendor(vendorId);
}

export async function findLatestSessionByVendor(vendorId: string) {
  return repo.findLatestSessionByVendor(vendorId);
}

export function stateOf(session: { state: repo.SessionSummary['state'] }) {
  return session.state;
}
