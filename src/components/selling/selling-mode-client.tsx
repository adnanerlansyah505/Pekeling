'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock3, Loader2, MapPin, Navigation, PauseCircle, Store, X } from 'lucide-react';
import { AreaMap } from '@/components/auth/area-map';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { getCurrentPosition, watchPosition, type Coordinates } from '@/platform/location';
import { AREA_PIN_ZOOM, distanceMeters, isWithinIndonesia, PILOT_CENTER, type MapPoint } from '@/platform/map';
import { isWakeLockSupported, requestWakeLock } from '@/platform/wake-lock';
import type { MenuItemDto } from '@/shared/menu';
import type { SellingSessionDto, SellingSessionSummaryDto } from '@/shared/selling-session';
import { SELLING_AREA_RADIUS_OPTIONS } from '@/shared/selling-session';

interface VendorContext {
  name: string;
  slug: string;
  status: 'pending' | 'approved' | 'suspended';
  operatingArea: string | null;
  fixedSpot: string | null;
}

interface Props {
  vendor: VendorContext | null;
  menuItems: MenuItemDto[];
  initialSummary: SellingSessionSummaryDto;
}

type Overlay = 'none' | 'move' | 'sale' | 'close';

function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

function formatClock(date: Date) {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).format(date);
}

function formatDuration(startedAt: string, nowMs: number) {
  const total = Math.max(0, Math.floor((nowMs - new Date(startedAt).getTime()) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function statusLabel(state: SellingSessionDto['state']) {
  switch (state) {
    case 'live':
      return { label: 'LIVE', className: 'border-lime/30 bg-lime/15 text-lime' };
    case 'last_known':
      return { label: 'TERAKHIR TERLIHAT', className: 'border-warning/30 bg-warning/15 text-warning' };
    case 'inactive':
      return { label: 'TIDAK AKTIF', className: 'border-on-dark-muted/40 bg-vendor-surface text-on-dark-muted' };
    case 'closed':
      return { label: 'TUTUP', className: 'border-on-dark-muted/40 bg-vendor-surface text-on-dark-muted' };
  }
}

function ageLabel(seconds: number) {
  if (seconds < 60) return `${seconds} dtk lalu`;
  return `${Math.round(seconds / 60)} mnt lalu`;
}

function accuracyQuality(accuracyM: number | null) {
  if (typeof accuracyM !== 'number') return null;
  if (accuracyM <= 50) return { label: 'Baik', tone: 'text-primary' as const };
  if (accuracyM <= 150) return { label: 'Cukup', tone: 'text-warning' as const };
  return { label: 'Kurang', tone: 'text-destructive' as const };
}

function formatAccuracy(accuracyM: number | null) {
  if (typeof accuracyM !== 'number') return null;
  return `Akurasi GPS ±${Math.round(accuracyM)} m (perkiraan posisi perangkat)`;
}

function createClientUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r % 4) + 8;
    return v.toString(16);
  });
}

export function SellingModeClient({ vendor, menuItems, initialSummary }: Props) {
  const [summary, setSummary] = useState(initialSummary);
  const [menu, setMenu] = useState(menuItems);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [point, setPoint] = useState<MapPoint>({ latitude: PILOT_CENTER.latitude, longitude: PILOT_CENTER.longitude });
  const [devicePoint, setDevicePoint] = useState<MapPoint | null>(null);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [radiusM, setRadiusM] = useState<number>(250);
  const [landmark, setLandmark] = useState('');
  const [menuSelection, setMenuSelection] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(menuItems.map((item) => [item.id, item.isAvailableToday])),
  );
  const [locating, setLocating] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const [overlay, setOverlay] = useState<Overlay>('none');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockSupported, setWakeLockSupported] = useState(true);
  const [gpsWarning, setGpsWarning] = useState<string | null>(null);
  const [hiddenWarning, setHiddenWarning] = useState(false);

  const [movePoint, setMovePoint] = useState<MapPoint>({ latitude: PILOT_CENTER.latitude, longitude: PILOT_CENTER.longitude });
  const [moveRadius, setMoveRadius] = useState<number>(250);
  const [moveLandmark, setMoveLandmark] = useState('');
  const [moveAccuracy, setMoveAccuracy] = useState<number | null>(null);
  const [moveDevicePoint, setMoveDevicePoint] = useState<MapPoint | null>(null);

  const [saleAmount, setSaleAmount] = useState('');
  const [saleQuantity, setSaleQuantity] = useState('1');
  const [saleNote, setSaleNote] = useState('');
  const [salePending, setSalePending] = useState(false);

  const active = summary.active;
  const activeRef = useRef(active);
  activeRef.current = active;
  const lastCoordsRef = useRef<Coordinates | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => { setWakeLockSupported(isWakeLockSupported()); }, []);

  const refreshSummary = useCallback(async () => {
    try {
      const next = await api.get<SellingSessionSummaryDto>('/api/vendor/selling-sessions/current');
      setSummary(next);
    } catch {
      // keep current state
    }
  }, []);

  const sendPing = useCallback(async (coords?: Coordinates | null) => {
    const session = activeRef.current;
    if (!session) return;
    const source = coords ?? lastCoordsRef.current;
    if (!source) return;
    try {
      const result = await api.post<{ session: SellingSessionDto }>(`/api/vendor/selling-sessions/${session.id}/ping`, {
        latitude: source.latitude,
        longitude: source.longitude,
        accuracyM: source.accuracy,
        speedMps: source.speed,
        batteryLevel: null,
      });
      if (result?.session) {
        setSummary((prev) => ({ ...prev, active: result.session }));
      }
      setGpsWarning(null);
    } catch (err) {
      if (err instanceof ApiClientError) setGpsWarning(err.message);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let wakeLock: { release: () => Promise<void>; addEventListener?: (type: string, cb: () => void) => void } | null = null;

    const acquireWakeLock = async () => {
      const lock = await requestWakeLock();
      if (stopped) {
        await lock?.release().catch(() => {});
        return;
      }
      wakeLock = lock as typeof wakeLock;
      setWakeLockActive(Boolean(lock));
      lock?.addEventListener?.('release', () => { if (!stopped) setWakeLockActive(false); });
    };

    void acquireWakeLock();

    const stopWatch = watchPosition(
      (coords) => {
        lastCoordsRef.current = coords;
        setGpsWarning(null);
      },
      (err) => { setGpsWarning(err.message); },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );

    const pingInterval = window.setInterval(() => { void sendPing(lastCoordsRef.current); }, 30000);

    const onVisibility = () => {
      const hidden = document.visibilityState !== 'visible';
      setHiddenWarning(hidden);
      if (hidden) {
        const session = activeRef.current;
        const coords = lastCoordsRef.current;
        if (session && coords && navigator.sendBeacon) {
          const blob = new Blob([JSON.stringify({
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracyM: coords.accuracy,
            speedMps: coords.speed,
            batteryLevel: null,
          })], { type: 'application/json' });
          navigator.sendBeacon(`/api/vendor/selling-sessions/${session.id}/ping`, blob);
        }
      } else {
        void acquireWakeLock();
        void sendPing(lastCoordsRef.current);
        void refreshSummary();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      stopWatch();
      window.clearInterval(pingInterval);
      document.removeEventListener('visibilitychange', onVisibility);
      void wakeLock?.release().catch(() => {});
    };
  }, [active, refreshSummary, sendPing]);

  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => { void refreshSummary(); }, 30000);
    return () => window.clearInterval(t);
  }, [active, refreshSummary]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!activeRef.current) return;
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const canStart = vendor?.status === 'approved';

  async function pickCurrentLocation(target: 'start' | 'move') {
    setLocating(true);
    setError(null);
    setStartError(null);
    try {
      const watched = lastCoordsRef.current;
      const watchedFresh = watched && Date.now() - watched.timestamp < 60_000;
      const watchedGood = watchedFresh && watched.accuracy <= 100;
      const current = watchedGood ? watched : await getCurrentPosition();

      if (!isWithinIndonesia(current)) {
        throw new Error('Lokasi terdeteksi di luar Indonesia. Geser pin ke lokasi jualanmu.');
      }
      const coords = { latitude: current.latitude, longitude: current.longitude };
      if (target === 'start') {
        setPoint(coords); setDevicePoint(coords); setAccuracyM(current.accuracy);
      } else {
        setMovePoint(coords); setMoveDevicePoint(coords); setMoveAccuracy(current.accuracy);
      }
      lastCoordsRef.current = current;
    } catch (err) {
      // Fallback: if one-shot lookup times out, use last watched fix when available.
      const watched = lastCoordsRef.current;
      if (watched && isWithinIndonesia(watched)) {
        const coords = { latitude: watched.latitude, longitude: watched.longitude };
        if (target === 'start') {
          setPoint(coords); setDevicePoint(coords); setAccuracyM(watched.accuracy);
          setStartError('Pakai lokasi terakhir yang tersedia. Akurasi mungkin kurang baik, cek lagi posisi pin sebelum mulai.');
        } else {
          setMovePoint(coords); setMoveDevicePoint(coords); setMoveAccuracy(watched.accuracy);
          setError('Pakai lokasi terakhir yang tersedia. Akurasi mungkin kurang baik, cek lagi posisi pin sebelum menyimpan.');
        }
        return;
      }
      const message = err instanceof Error ? err.message : 'Gagal mengambil lokasi.';
      if (target === 'start') setStartError(message); else setError(message);
    } finally {
      setLocating(false);
    }
  }

  async function handleStart() {
    if (!vendor) return;
    setStartError(null);
    if (!devicePoint) { setStartError('Ambil lokasi perangkat dulu sebelum mulai jualan.'); return; }
    if (typeof accuracyM === 'number' && accuracyM > 500) { setStartError(`Akurasi GPS masih ${Math.round(accuracyM)} m. Coba lagi sampai maksimal 500 m.`); return; }
    const dist = distanceMeters(point, devicePoint);
    if (dist > 3000) { setStartError(`Titik jualan terlalu jauh dari lokasimu (${Math.round(dist)} m). Maksimal 3 km.`); return; }

    setStarting(true);
    try {
      const changes = menu.filter((item) => menuSelection[item.id] !== item.isAvailableToday);
      for (const item of changes) {
        await api.patch<MenuItemDto>(`/api/vendor/menu/${item.id}`, { isAvailableToday: Boolean(menuSelection[item.id]) });
      }
      if (changes.length > 0) {
        setMenu((prev) => prev.map((item) => ({ ...item, isAvailableToday: Boolean(menuSelection[item.id]) })));
      }

      const result = await api.post<SellingSessionSummaryDto & { session: SellingSessionDto; resumed: boolean }>('/api/vendor/selling-sessions', {
        latitude: point.latitude,
        longitude: point.longitude,
        deviceLatitude: devicePoint.latitude,
        deviceLongitude: devicePoint.longitude,
        accuracyM,
        areaRadiusM: radiusM,
        landmark: landmark.trim() || undefined,
      });
      setSummary({ active: result.session, todayRevenue: result.todayRevenue, todayRevenueLabel: result.todayRevenueLabel, todayTransactionCount: result.todayTransactionCount, todayQuantityTotal: result.todayQuantityTotal });
      setNotice(result.resumed ? 'Sesi jualan aktif dilanjutkan.' : 'Mode jualan dimulai. Lokasimu sekarang terlihat oleh pembeli di sekitar.');
    } catch (err) {
      setStartError(err instanceof ApiClientError ? err.message : 'Gagal memulai jualan.');
    } finally {
      setStarting(false);
    }
  }

  async function handleEnableAutoFollow() {
    if (!active) return;
    setBusy(true);
    setError(null);
    try {
      const watched = lastCoordsRef.current;
      const watchedFresh = watched && Date.now() - watched.timestamp < 60_000;
      const watchedGood = watchedFresh && watched.accuracy <= 100;
      const current = watchedGood ? watched : await getCurrentPosition();
      if (!isWithinIndonesia(current)) throw new Error('Lokasi terdeteksi di luar Indonesia.');
      const result = await api.post<{ session: SellingSessionDto }>(`/api/vendor/selling-sessions/${active.id}/follow`, {
        latitude: current.latitude,
        longitude: current.longitude,
        accuracyM: current.accuracy,
        speedMps: current.speed,
      });
      setSummary((prev) => ({ ...prev, active: result.session }));
      setNotice('Pin sekarang mengikuti lokasi perangkat secara otomatis.');
    } catch (err) {
      const watched = lastCoordsRef.current;
      if (watched && isWithinIndonesia(watched)) {
        try {
          const result = await api.post<{ session: SellingSessionDto }>(`/api/vendor/selling-sessions/${active.id}/follow`, {
            latitude: watched.latitude,
            longitude: watched.longitude,
            accuracyM: watched.accuracy,
            speedMps: watched.speed,
          });
          setSummary((prev) => ({ ...prev, active: result.session }));
          setNotice('Pin sekarang mengikuti lokasi perangkat (pakai lokasi terakhir yang tersedia).');
          return;
        } catch (inner) {
          setError(inner instanceof ApiClientError ? inner.message : 'Gagal mengaktifkan mode otomatis.');
          return;
        }
      }
      setError(err instanceof ApiClientError ? err.message : err instanceof Error ? err.message : 'Gagal mengaktifkan mode otomatis.');
    } finally {
      setBusy(false);
    }
  }

  async function handleMove() {
    if (!active) return;
    setError(null);
    if (!moveDevicePoint) { setError('Ambil lokasi perangkat dulu sebelum pindah lokasi.'); return; }
    if (typeof moveAccuracy === 'number' && moveAccuracy > 500) { setError(`Akurasi GPS masih ${Math.round(moveAccuracy)} m. Coba lagi.`); return; }
    const dist = distanceMeters(movePoint, moveDevicePoint);
    if (dist > 3000) { setError(`Titik jualan terlalu jauh dari lokasimu (${Math.round(dist)} m). Maksimal 3 km.`); return; }
    setBusy(true);
    try {
      const result = await api.patch<{ session: SellingSessionDto }>(`/api/vendor/selling-sessions/${active.id}`, {
        latitude: movePoint.latitude,
        longitude: movePoint.longitude,
        deviceLatitude: moveDevicePoint.latitude,
        deviceLongitude: moveDevicePoint.longitude,
        accuracyM: moveAccuracy,
        areaRadiusM: moveRadius,
        landmark: moveLandmark.trim() || undefined,
      });
      setSummary((prev) => ({ ...prev, active: result.session }));
      setOverlay('none');
      setNotice('Lokasi jualan diperbarui.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal memindahkan lokasi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaleSubmit() {
    if (!active) return;
    const amount = Number(saleAmount.replace(/[^\d]/g, ''));
    const quantity = Number(saleQuantity || '0');
    if (!Number.isFinite(amount) || amount <= 0) { setError('Nominal penjualan harus lebih dari 0.'); return; }
    if (!Number.isInteger(quantity) || quantity < 0) { setError('Jumlah porsi tidak valid.'); return; }
    setSalePending(true);
    setError(null);
    try {
      await api.post('/api/vendor/sales', { amount, quantity, note: saleNote.trim() || undefined, clientUuid: createClientUuid() });
      setSaleAmount(''); setSaleQuantity('1'); setSaleNote('');
      setNotice('Penjualan dicatat.');
      await refreshSummary();
      setOverlay('none');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal mencatat penjualan.');
    } finally {
      setSalePending(false);
    }
  }

  async function handleClose() {
    if (!active) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.post<SellingSessionSummaryDto & { session: SellingSessionDto | null }>(`/api/vendor/selling-sessions/${active.id}/close`);
      setSummary({ active: null, todayRevenue: result.todayRevenue, todayRevenueLabel: result.todayRevenueLabel, todayTransactionCount: result.todayTransactionCount, todayQuantityTotal: result.todayQuantityTotal });
      setOverlay('none');
      setNotice('Sesi jualan ditutup. Lokasi presisi tidak lagi ditampilkan ke publik.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Gagal menutup sesi jualan.');
    } finally {
      setBusy(false);
    }
  }

  function openMove() {
    if (!active) return;
    const watched = lastCoordsRef.current;
    const watchedFresh = watched && Date.now() - watched.timestamp < 60_000;
    setMovePoint({ latitude: active.latitude, longitude: active.longitude });
    setMoveRadius(active.areaRadiusM ?? 250);
    setMoveLandmark(active.landmark ?? '');
    setMoveDevicePoint(watchedFresh ? { latitude: watched.latitude, longitude: watched.longitude } : null);
    setMoveAccuracy(watchedFresh ? watched.accuracy : null);
    setError(null);
    setOverlay('move');
  }

  if (!vendor) {
    return (
      <div className="bg-background min-h-svh px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <Card className="border-dashed p-8 text-center">
            <Store className="text-muted-foreground mx-auto size-8" />
            <h1 className="text-foreground mt-4 text-xl font-bold">Profil usaha belum tersedia</h1>
            <p className="text-muted-foreground mt-2 text-sm">Lengkapi pendaftaran usaha dulu sebelum mulai jualan.</p>
            <Button asChild className="mt-5"><Link href="/daftar/pedagang/usaha">Lengkapi profil usaha</Link></Button>
          </Card>
        </div>
      </div>
    );
  }

  // ACTIVE MODE
  if (active) {
    const st = statusLabel(active.state);
    return (
      <div className="bg-vendor-screen text-on-dark min-h-svh">
        <div className="mx-auto flex min-h-svh w-full max-w-[81rem] flex-col px-4 py-5 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <Link href="/beranda" className="text-on-dark-muted hover:text-on-dark inline-flex items-center gap-2 text-sm">
              <ArrowLeft className="size-4" /> Beranda
            </Link>
            <span className={cn('inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold tracking-wide', st.className)}>
              {st.label}
            </span>
          </div>

          <div className="mt-8 grid flex-1 gap-6 lg:grid-cols-[1fr_420px]">
            <div>
              <p className="text-on-dark-muted text-sm font-medium">{vendor.name}</p>
              <p className="mt-2 text-6xl font-bold tracking-tight tabular-nums sm:text-7xl">{formatClock(new Date(nowMs))}</p>
              <p className="text-on-dark-muted mt-3 text-lg">Durasi jualan <span className="text-on-dark font-semibold tabular-nums">{formatDuration(active.startedAt, nowMs)}</span></p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
                <span className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5',
                  active.state === 'live'
                    ? 'border-lime/30 bg-lime/15 text-lime'
                    : 'border-on-dark-muted/30 bg-vendor-surface text-on-dark-muted',
                )}>
                  <span className={cn('size-2 rounded-full', active.state === 'live' ? 'bg-lime' : 'bg-warning')} />
                  {active.state === 'live' ? 'Lokasi terkini' : 'Lokasi belum diperbarui'}
                </span>
                <span className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5',
                  active.movement === 'moving'
                    ? 'border-lime/30 bg-lime/15 text-lime'
                    : 'border-on-dark-muted/30 bg-vendor-surface text-on-dark-muted',
                )}>
                  <span className={cn('size-2 rounded-full', active.movement === 'moving' ? 'bg-lime animate-pulse' : 'bg-on-dark-muted')} />
                  {active.movement === 'moving' ? 'Sedang bergerak' : active.movement === 'stopped' ? 'Berhenti' : 'Status gerak belum diketahui'}
                </span>
                <span className="text-on-dark-muted">Diperbarui {ageLabel(active.ageSeconds)}</span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <span className={cn(
                  'inline-flex items-center rounded-full border px-3 py-1.5',
                  active.positionMode === 'auto'
                    ? 'border-on-dark-muted/25 bg-vendor-surface text-on-dark-muted'
                    : 'border-warning/30 bg-warning/15 text-warning',
                )}>
                  {active.positionMode === 'auto' ? 'Pin mengikuti lokasi perangkat' : 'Pin manual'}
                </span>
                {active.positionMode === 'manual' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="border border-on-dark-muted/40 text-on-dark hover:bg-vendor-surface hover:text-on-dark"
                    onClick={() => void handleEnableAutoFollow()}
                    disabled={busy}
                  >
                    <Navigation className="size-4" /> Ikuti lokasi perangkat
                  </Button>
                )}
              </div>

              {(hiddenWarning || gpsWarning || !wakeLockSupported) && (
                <div className="mt-6 space-y-3">
                  {hiddenWarning && (
                    <Alert variant="warning" className="border-warning/40 bg-warning/10 text-on-dark">
                      <AlertTitle>Mode jualan sedang di latar belakang</AlertTitle>
                      <AlertDescription className="text-on-dark-muted">Buka kembali aplikasi agar lokasi tetap diperbarui.</AlertDescription>
                    </Alert>
                  )}
                  {gpsWarning && (
                    <Alert variant="warning" className="border-warning/40 bg-warning/10 text-on-dark">
                      <AlertTitle>Lokasi bermasalah</AlertTitle>
                      <AlertDescription className="text-on-dark-muted">{gpsWarning}</AlertDescription>
                    </Alert>
                  )}
                  {!wakeLockSupported && (
                    <Alert className="border-on-dark-muted/30 bg-vendor-surface text-on-dark">
                      <AlertTitle>Layar mungkin mati otomatis</AlertTitle>
                      <AlertDescription className="text-on-dark-muted">Perangkat ini tidak mendukung wake lock. Usahakan layar tetap menyala saat berjualan.</AlertDescription>
                    </Alert>
                  )}
                  {wakeLockSupported && !wakeLockActive && !hiddenWarning && (
                    <p className="text-on-dark-muted text-xs">Wake lock belum aktif. Layar bisa mati jika tidak disentuh.</p>
                  )}
                </div>
              )}

              {notice && <p className="text-lime mt-6 text-sm">{notice}</p>}
              {error && <p className="text-warning mt-6 text-sm">{error}</p>}

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <Button type="button" variant="secondary" className="bg-vendor-surface text-on-dark hover:bg-vendor-surface-raised border-0" onClick={openMove}>
                  <Navigation className="size-4" /> Pindah lokasi
                </Button>
                <Button type="button" variant="secondary" className="bg-vendor-surface text-on-dark hover:bg-vendor-surface-raised border-0" onClick={() => { setError(null); setOverlay('sale'); }}>
                  <Store className="size-4" /> Catat penjualan
                </Button>
                <Button type="button" className="bg-lime text-lime-foreground hover:bg-lime/90" onClick={() => { setError(null); setOverlay('close'); }}>
                  <PauseCircle className="size-4" /> Tutup jualan
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              <Card className="bg-vendor-surface border-0 text-on-dark">
                <CardHeader><CardTitle className="text-on-dark text-base">Pendapatan hari ini</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-4xl font-bold tracking-tight">{summary.todayRevenueLabel || formatRupiah(summary.todayRevenue)}</p>
                  <div className="text-on-dark-muted flex gap-6 text-sm">
                    <span>{summary.todayTransactionCount} transaksi</span>
                    <span>{summary.todayQuantityTotal} porsi</span>
                  </div>
                  <p className="text-on-dark-muted text-xs">Termasuk penjualan yang kamu catat hari ini.</p>
                </CardContent>
              </Card>

              <Card className="bg-vendor-surface border-0 text-on-dark">
                <CardHeader><CardTitle className="text-on-dark text-base">Lokasi jualan</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-on-dark font-medium">{active.landmark || 'Patokan belum diisi'}</p>
                  <p className="text-on-dark-muted">Radius area {active.areaRadiusM ?? 250} m</p>
                  <p className="text-on-dark-muted">Pembaruan otomatis tiap 30 detik saat halaman ini terbuka.</p>
                </CardContent>
              </Card>
            </div>
          </div>

          <p className="text-on-dark-muted mt-8 text-xs">
            Mode Jualan perlu tetap terbuka dan layar menyala. Jika aplikasi ditutup, lokasi tidak terus dilacak.
          </p>
        </div>

        {overlay !== 'none' && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-auth-panel/60 p-4 sm:items-center">
            <div className="bg-card text-foreground max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-lg sm:p-6">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold">
                    {overlay === 'move' ? 'Pindah lokasi' : overlay === 'sale' ? 'Catat penjualan' : 'Tutup jualan?'}
                  </h2>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {overlay === 'move' ? 'Perbarui titik dan patokan jualanmu.' : overlay === 'sale' ? 'Catat penjualan tanpa meninggalkan mode jualan.' : 'Lokasi akan berhenti ditampilkan ke pembeli setelah sesi ditutup.'}
                  </p>
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label="Tutup" onClick={() => setOverlay('none')}><X /></Button>
              </div>

              {error && <p className="text-destructive mb-4 text-sm">{error}</p>}

              {overlay === 'move' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" onClick={() => void pickCurrentLocation('move')} disabled={locating}>
                      {locating ? <Loader2 className="size-4 animate-spin" /> : <MapPin className="size-4" />}
                      Pakai lokasi saat ini
                    </Button>
                    {moveDevicePoint ? (
                      <span className="text-muted-foreground text-xs">Titik biru = lokasi perangkat. Pin = titik jualan.</span>
                    ) : (
                      <span className="text-muted-foreground text-xs">Lokasi perangkat belum tersedia. Tekan “Pakai lokasi saat ini”.</span>
                    )}
                  </div>
                  {typeof moveAccuracy === 'number' && (
                    <div className="bg-muted rounded-xl px-3 py-2 text-xs">
                      <p className="text-foreground font-medium">{formatAccuracy(moveAccuracy)}</p>
                      <p className="text-muted-foreground mt-1">
                        Ini perkiraan ketidakpastian posisi perangkat, bukan jarak pin ke lokasi asli.
                        {accuracyQuality(moveAccuracy)?.label === 'Kurang' ? ' Coba di area terbuka atau geser pin secara manual.' : ''}
                      </p>
                    </div>
                  )}
                  <div className="overflow-hidden rounded-2xl border border-map-border">
                    <AreaMap
                      point={movePoint}
                      radiusMeters={moveRadius}
                      onChange={setMovePoint}
                      devicePoint={moveDevicePoint}
                      deviceAccuracyM={moveAccuracy}
                      initialZoom={AREA_PIN_ZOOM}
                    />
                  </div>
                  <div>
                    <Label>Radius area</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {SELLING_AREA_RADIUS_OPTIONS.map((value) => (
                        <button key={value} type="button" onClick={() => setMoveRadius(value)} className={cn('rounded-full border px-4 py-2 text-sm font-medium', moveRadius === value ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:text-foreground')}>
                          {value} m
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="move-landmark">Patokan lokasi</Label>
                    <Input id="move-landmark" value={moveLandmark} onChange={(e) => setMoveLandmark(e.target.value)} placeholder="Contoh: Di depan gerbang perumahan" className="mt-2" />
                  </div>
                  <p className="text-muted-foreground text-xs">Menyimpan lokasi akan mengunci pin secara manual. Kamu bisa kembali ke mode otomatis setelahnya.</p>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setOverlay('none')}>Batal</Button>
                    <Button type="button" className="flex-1" onClick={() => void handleMove()} disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan lokasi'}</Button>
                  </div>
                </div>
              )}

              {overlay === 'sale' && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="sale-amount">Nominal (Rp)</Label>
                    <Input id="sale-amount" inputMode="numeric" value={saleAmount} onChange={(e) => setSaleAmount(e.target.value.replace(/[^\d]/g, ''))} placeholder="10000" className="mt-2" />
                  </div>
                  <div>
                    <Label htmlFor="sale-qty">Porsi</Label>
                    <Input id="sale-qty" inputMode="numeric" value={saleQuantity} onChange={(e) => setSaleQuantity(e.target.value.replace(/[^\d]/g, ''))} placeholder="1" className="mt-2" />
                  </div>
                  <div>
                    <Label htmlFor="sale-note">Catatan (opsional)</Label>
                    <Input id="sale-note" value={saleNote} onChange={(e) => setSaleNote(e.target.value)} placeholder="Contoh: siomay + es teh" className="mt-2" />
                  </div>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setOverlay('none')}>Batal</Button>
                    <Button type="button" className="flex-1" onClick={() => void handleSaleSubmit()} disabled={salePending}>{salePending ? 'Menyimpan...' : 'Simpan penjualan'}</Button>
                  </div>
                </div>
              )}

              {overlay === 'close' && (
                <div className="space-y-4">
                  <div className="bg-muted rounded-2xl p-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div><p className="text-muted-foreground text-xs">Durasi</p><p className="text-foreground mt-1 font-semibold tabular-nums">{formatDuration(active.startedAt, nowMs)}</p></div>
                      <div><p className="text-muted-foreground text-xs">Pendapatan hari ini</p><p className="text-foreground mt-1 font-semibold">{summary.todayRevenueLabel}</p></div>
                      <div><p className="text-muted-foreground text-xs">Transaksi</p><p className="text-foreground mt-1 font-semibold">{summary.todayTransactionCount}</p></div>
                    </div>
                  </div>
                  <p className="text-muted-foreground text-sm">Setelah ditutup, kamu tetap bisa melihat catatan penjualan dan chat yang sudah ada.</p>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setOverlay('none')}>Lanjut jualan</Button>
                    <Button type="button" className="flex-1" onClick={() => void handleClose()} disabled={busy}>{busy ? 'Menutup...' : 'Tutup jualan'}</Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // START SCREEN
  return (
    <div className="bg-background min-h-svh">
      <div className="mx-auto w-full max-w-[81rem] px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" aria-label="Kembali"><Link href="/beranda"><ArrowLeft /></Link></Button>
          <div>
            <p className="text-muted-foreground text-xs font-bold tracking-[0.2em] uppercase">Mode jualan</p>
            <h1 className="text-foreground mt-1 text-3xl font-bold tracking-tight">Mulai jualan</h1>
          </div>
        </div>

        {!canStart && (
          <Alert variant={vendor.status === 'suspended' ? 'destructive' : 'warning'} className="mb-6">
            <AlertTitle>{vendor.status === 'pending' ? 'Profil masih ditinjau' : 'Profil ditangguhkan'}</AlertTitle>
            <AlertDescription>
              {vendor.status === 'pending'
                ? 'Mode jualan bisa dipakai setelah profil usahamu disetujui.'
                : 'Hubungi admin untuk informasi lebih lanjut sebelum mulai jualan.'}
            </AlertDescription>
          </Alert>
        )}

        {notice && <Alert variant="success" className="mb-6"><AlertTitle>Berhasil</AlertTitle><AlertDescription>{notice}</AlertDescription></Alert>}
        {startError && <Alert variant="destructive" className="mb-6"><AlertTitle>Tidak bisa mulai jualan</AlertTitle><AlertDescription>{startError}</AlertDescription></Alert>}

        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Lokasi jualan</CardTitle>
                <p className="text-muted-foreground text-sm">Gunakan lokasi perangkat, lalu sesuaikan pin kalau perlu. Lokasi hanya diperbarui saat Mode Jualan terbuka.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" onClick={() => void pickCurrentLocation('start')} disabled={locating || !canStart}>
                    {locating ? <Loader2 className="size-4 animate-spin" /> : <MapPin className="size-4" />}
                    Gunakan lokasi saat ini
                  </Button>
                </div>
                {typeof accuracyM === 'number' && (
                  <div className="bg-muted rounded-xl px-3 py-2 text-xs">
                    <p className="text-foreground font-medium">{formatAccuracy(accuracyM)}</p>
                    <p className="text-muted-foreground mt-1">
                      Ini perkiraan ketidakpastian posisi perangkat. Titik biru = lokasi perangkat, pin = titik jualan.
                    </p>
                  </div>
                )}
                <div className="overflow-hidden rounded-2xl border border-map-border">
                  <AreaMap point={point} radiusMeters={radiusM} onChange={setPoint} devicePoint={devicePoint} deviceAccuracyM={accuracyM} initialZoom={AREA_PIN_ZOOM} />
                </div>
                <p className="text-muted-foreground text-xs">Geser pin ke titik jualan. Pin harus masih dalam jarak 3 km dari lokasi perangkat.</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Detail sesi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Radius area jualan</Label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SELLING_AREA_RADIUS_OPTIONS.map((value) => (
                      <button key={value} type="button" onClick={() => setRadiusM(value)} disabled={!canStart} className={cn('rounded-full border px-4 py-2 text-sm font-medium transition-colors', radiusM === value ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:text-foreground')}>
                        {value} m
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label htmlFor="landmark">Patokan lokasi</Label>
                  <Input id="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Contoh: Di depan gerbang perumahan" className="mt-2" disabled={!canStart} />
                  <p className="text-muted-foreground mt-2 text-xs">Patokan membantu pembeli menemukanmu lebih cepat.</p>
                </div>
                <div className="bg-muted/50 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <Clock3 className="text-muted-foreground mt-0.5 size-4" />
                    <div>
                      <p className="text-foreground text-sm font-medium">Batas sesi 18 jam</p>
                      <p className="text-muted-foreground mt-1 text-xs">Kamu bisa mulai kapan saja. Sesi akan berakhir otomatis setelah 18 jam jika belum ditutup.</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Menu hari ini</CardTitle>
                <p className="text-muted-foreground text-sm">Centang menu yang tersedia saat mulai jualan.</p>
              </CardHeader>
              <CardContent>
                {menu.length === 0 ? (
                  <div className="border-divider rounded-xl border border-dashed p-5 text-center">
                    <p className="text-foreground text-sm font-medium">Belum ada menu</p>
                    <p className="text-muted-foreground mt-1 text-sm">Kamu tetap bisa mulai jualan, lalu tambah menu nanti.</p>
                    <Link href="/beranda/usaha/menu" className="text-primary hover:text-primary/80 mt-3 inline-flex text-sm font-medium">Kelola menu</Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {menu.map((item) => {
                      const checked = Boolean(menuSelection[item.id]);
                      return (
                        <label key={item.id} className={cn('border-border flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors', checked ? 'bg-lime/20' : 'bg-background')}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => setMenuSelection((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                            disabled={!canStart || starting}
                            className="accent-primary size-4"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-foreground text-sm font-medium">{item.name}</p>
                            <p className="text-muted-foreground text-xs">{item.priceLabel}</p>
                          </div>
                          <span className={cn('text-xs font-medium', checked ? 'text-primary' : 'text-muted-foreground')}>
                            {checked ? 'Tersedia' : 'Habis'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-primary/20 bg-lime/20">
              <CardContent className="p-5">
                <p className="text-foreground text-sm font-semibold">Sebelum mulai</p>
                <ul className="text-muted-foreground mt-3 space-y-2 text-sm">
                  <li>• Izin lokasi diminta saat kamu menekan tombol lokasi.</li>
                  <li>• Biarkan halaman ini terbuka agar pembeli bisa melihat posisi terkini.</li>
                  <li>• Kamu bisa pindah lokasi atau tutup jualan kapan saja.</li>
                </ul>
                <Button type="button" size="lg" className="mt-5 w-full" onClick={() => void handleStart()} disabled={!canStart || starting || locating}>
                  {starting ? <><Loader2 className="size-4 animate-spin" /> Menyiapkan...</> : 'Mulai Jualan'}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
