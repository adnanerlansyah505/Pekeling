'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';
import { PublicHeaderActions } from '@/components/navigation/public-header-actions';
import { SearchControls } from '@/components/search/search-controls';
import { VendorDetail } from '@/components/search/vendor-detail';
import { VendorList } from '@/components/search/vendor-list';
import { VendorMap } from '@/components/search/vendor-map';
import { api } from '@/lib/api-client';
import {
  CATEGORY_OPTIONS,
  DEMO_VENDORS,
  NEARBY_POLL_MS,
  RATING_OPTIONS,
  type Vendor,
} from '@/lib/demo-vendors';
import { getCurrentPosition } from '@/platform/location';
import { distanceMeters, isWithinIndonesia, PILOT_CENTER, type MapPoint } from '@/platform/map';
import type { PublicUser } from '@/shared/types';

const CONTAINER = 'mx-auto w-full max-w-[81rem] px-6';

const KELURAHAN_POINTS: Record<string, MapPoint> = {
  'Cikarang Utara': PILOT_CENTER,
  'Cikarang Barat': { latitude: -6.263, longitude: 107.142 },
  'Cikarang Pusat': { latitude: -6.233, longitude: 107.151 },
};

interface NearbyResponse {
  vendors: Vendor[];
  polledAt: string;
}

export function VendorSearch({
  user,
  initialFavoriteSlugs,
}: {
  user: PublicUser | null;
  initialFavoriteSlugs: string[];
}) {
  const [query, setQuery] = useState('');
  const [radiusMetres, setRadiusMetres] = useState(1000);
  const [category, setCategory] = useState<(typeof CATEGORY_OPTIONS)[number]>('Semua');
  const [liveOnly, setLiveOnly] = useState(false);
  const [rating, setRating] = useState<(typeof RATING_OPTIONS)[number]>('Semua');
  const [center, setCenter] = useState<MapPoint>(PILOT_CENTER);
  const [vendors, setVendors] = useState<Vendor[]>(DEMO_VENDORS);
  const [selected, setSelected] = useState<Vendor | null>(null);
  const [favoriteSlugs, setFavoriteSlugs] = useState(() => new Set(initialFavoriteSlugs));
  const [locationLabel, setLocationLabel] = useState('Cikarang Utara');
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  function handleFavoriteChange(vendorSlug: string, favorite: boolean) {
    setFavoriteSlugs((current) => {
      const next = new Set(current);
      if (favorite) next.add(vendorSlug);
      else next.delete(vendorSlug);
      return next;
    });
  }

  const navLinks = [
    { label: 'Jelajah', href: '/cari', active: true },
    ...(user?.role === 'customer' ? [{ label: 'Favorit', href: '/favorit', active: false }] : []),
    { label: 'Panduan', href: '/#faq', active: false },
  ];

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const params = new URLSearchParams({
          lat: String(center.latitude),
          lng: String(center.longitude),
          radius: String(radiusMetres),
        });
        const response = await api.get<NearbyResponse>(`/api/geo/nearby?${params}`);
        if (active) setVendors(response.vendors);
      } catch {
        if (active) {
          // Recompute against the active centre: stale demo distances would
          // otherwise plot Cikarang vendors next to a user elsewhere.
          setVendors(
            DEMO_VENDORS.map((vendor) => ({
              ...vendor,
              distanceMeters: vendor.coordinates
                ? Math.round(distanceMeters(center, vendor.coordinates))
                : vendor.distanceMeters,
            })).filter((vendor) => vendor.distanceMeters <= radiusMetres),
          );
        }
      }
    };

    void load();
    const timer = setInterval(() => void load(), NEARBY_POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [center, radiusMetres]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const minimumRating = rating === 'Semua' ? 0 : Number.parseFloat(rating);

    return vendors
      .filter((vendor) => vendor.distanceMeters <= radiusMetres)
      .filter((vendor) => category === 'Semua' || vendor.category === category)
      .filter((vendor) => !liveOnly || vendor.status === 'fresh')
      .filter((vendor) => vendor.rating >= minimumRating)
      .filter((vendor) => {
        if (!needle) return true;
        const haystack = [
          vendor.name,
          vendor.categoryLabel,
          ...vendor.menu.map((item) => item.name),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(needle);
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'fresh' ? -1 : 1;
        if (a.distanceMeters !== b.distanceMeters) return a.distanceMeters - b.distanceMeters;
        return a.ageSeconds - b.ageSeconds;
      });
  }, [category, liveOnly, query, radiusMetres, rating, vendors]);

  useEffect(() => {
    if (!selected) return;
    const fresh = vendors.find((vendor) => vendor.id === selected.id);
    if (fresh) setSelected(fresh);
  }, [selected, vendors]);

  async function handleLocate() {
    setLocating(true);
    setLocationError(null);
    try {
      const current = await getCurrentPosition();
      if (!isWithinIndonesia(current)) {
        setLocationError(
          `Lokasi terdeteksi di luar Indonesia (${current.latitude.toFixed(3)}, ${current.longitude.toFixed(3)}). Pilih kelurahan manual.`,
        );
        return;
      }
      setCenter({ latitude: current.latitude, longitude: current.longitude });
      setLocationLabel('Lokasi saya');
      setLocationOpen(false);
      setLocationError(null);
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'Lokasi tidak tersedia saat ini.');
    } finally {
      setLocating(false);
    }
  }

  function chooseKelurahan(name: string) {
    setLocationLabel(name);
    setCenter(KELURAHAN_POINTS[name] ?? PILOT_CENTER);
    setLocationError(null);
    setLocationOpen(false);
  }

  const desktopControls = (
    <SearchControls
      query={query}
      onQueryChange={setQuery}
      radiusMetres={radiusMetres}
      onRadiusChange={setRadiusMetres}
      category={category}
      onCategoryChange={setCategory}
      liveOnly={liveOnly}
      onLiveOnlyChange={setLiveOnly}
      rating={rating}
      onRatingChange={setRating}
      locationLabel={locationLabel}
      locationOpen={locationOpen}
      onToggleLocation={() => setLocationOpen((open) => !open)}
      onLocate={() => void handleLocate()}
      onChooseKelurahan={chooseKelurahan}
      locationError={locationError}
      locating={locating}
    />
  );

  const map = (
    <VendorMap
      vendors={filtered}
      center={center}
      selectedId={selected?.id ?? null}
      radiusMetres={radiusMetres}
      locating={locating}
      onSelect={setSelected}
      onLocate={() => void handleLocate()}
    />
  );

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <header className="border-border/60 bg-background/90 sticky top-0 z-30 border-b backdrop-blur">
        <div className={`${CONTAINER} flex h-16 items-center justify-between gap-4 sm:h-20`}>
          <Logo />
          <nav className="hidden items-center gap-8 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={`text-sm transition-colors ${
                  link.active
                    ? 'text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground font-medium'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            <PublicHeaderActions user={user} logoutRedirect="/cari" />
          </div>
        </div>
      </header>

      {/* Desktop controls. */}
      <section className={`${CONTAINER} hidden pt-10 lg:block`}>{desktopControls}</section>

      {/* Mobile controls float above the map. */}
      <section className="relative z-10 pt-4 lg:hidden">
        <div className="mx-auto w-full max-w-[81rem] px-4">
          <div className="border-border bg-background/95 rounded-2xl border p-4 shadow-lg backdrop-blur">
            <SearchControls
              query={query}
              onQueryChange={setQuery}
              radiusMetres={radiusMetres}
              onRadiusChange={setRadiusMetres}
              category={category}
              onCategoryChange={setCategory}
              liveOnly={liveOnly}
              onLiveOnlyChange={setLiveOnly}
              rating={rating}
              onRatingChange={setRating}
              locationLabel={locationLabel}
              locationOpen={locationOpen}
              onToggleLocation={() => setLocationOpen((open) => !open)}
              onLocate={() => void handleLocate()}
              onChooseKelurahan={chooseKelurahan}
              locationError={locationError}
              locating={locating}
              compact
            />
          </div>
        </div>
      </section>

      {/* One Leaflet instance: fixed background on mobile, right grid cell on desktop. */}
      <main className={`${CONTAINER} relative flex-1 pb-[46svh] lg:pb-10`}>
        <div className="grid gap-6 lg:h-[36rem] lg:grid-cols-[22rem_minmax(0,1fr)] lg:pt-6">
          <aside className="hidden min-h-0 lg:order-1 lg:block lg:overflow-y-auto lg:pr-1">
            <VendorList
              vendors={filtered}
              radiusMetres={radiusMetres}
              onSelect={setSelected}
              favoriteSlugs={favoriteSlugs}
              viewerRole={user?.role ?? null}
              loginNext="/cari"
              onFavoriteChange={handleFavoriteChange}
            />
          </aside>
          <div className="lg:order-2">
            <div className="lg:border-map-border fixed inset-x-0 top-16 bottom-0 lg:static lg:h-full lg:overflow-hidden lg:rounded-[32px] lg:border">
              {map}
            </div>
          </div>
        </div>
      </main>

      {/* Mobile vendor list behaves like a bottom sheet. */}
      <div className="border-border bg-card fixed inset-x-0 bottom-0 z-20 max-h-[46svh] overflow-y-auto rounded-t-2xl border-t p-4 shadow-xl lg:hidden">
        <div className="mx-auto w-full max-w-[81rem]">
          <VendorList
            vendors={filtered}
            radiusMetres={radiusMetres}
            onSelect={setSelected}
            favoriteSlugs={favoriteSlugs}
            viewerRole={user?.role ?? null}
            loginNext="/cari"
            onFavoriteChange={handleFavoriteChange}
            compact
          />
        </div>
      </div>

      {selected && (
        <VendorDetail
          vendor={selected}
          onClose={() => setSelected(null)}
          isFavorite={favoriteSlugs.has(selected.id)}
          viewerRole={user?.role ?? null}
          loginNext="/cari"
          onFavoriteChange={handleFavoriteChange}
        />
      )}
    </div>
  );
}
