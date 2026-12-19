'use client';

import { ChevronDown, Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CATEGORY_OPTIONS,
  KELURAHAN_OPTIONS,
  RADIUS_OPTIONS,
  RATING_OPTIONS,
} from '@/lib/demo-vendors';
import { cn } from '@/lib/utils';

interface SearchControlsProps {
  query: string;
  onQueryChange: (value: string) => void;
  radiusMetres: number;
  onRadiusChange: (value: number) => void;
  category: (typeof CATEGORY_OPTIONS)[number];
  onCategoryChange: (value: (typeof CATEGORY_OPTIONS)[number]) => void;
  liveOnly: boolean;
  onLiveOnlyChange: (value: boolean) => void;
  rating: (typeof RATING_OPTIONS)[number];
  onRatingChange: (value: (typeof RATING_OPTIONS)[number]) => void;
  locationLabel: string;
  locationOpen: boolean;
  onToggleLocation: () => void;
  onLocate: () => void;
  onChooseKelurahan: (name: string) => void;
  locationError: string | null;
  locating: boolean;
  compact?: boolean;
}

export function SearchControls({
  query,
  onQueryChange,
  radiusMetres,
  onRadiusChange,
  category,
  onCategoryChange,
  liveOnly,
  onLiveOnlyChange,
  rating,
  onRatingChange,
  locationLabel,
  locationOpen,
  onToggleLocation,
  onLocate,
  onChooseKelurahan,
  locationError,
  locating,
  compact = false,
}: SearchControlsProps) {
  const categoryButtons = CATEGORY_OPTIONS.map((option) => (
    <Button
      key={option}
      type="button"
      size="sm"
      className="shrink-0 rounded-full"
      variant={category === option ? 'default' : 'outline'}
      onClick={() => onCategoryChange(option)}
    >
      {option}
    </Button>
  ));

  const radiusButtons = RADIUS_OPTIONS.map((option) => (
    <Button
      key={option.value}
      type="button"
      size="sm"
      className="shrink-0 rounded-full"
      variant={radiusMetres === option.value ? 'default' : 'outline'}
      onClick={() => onRadiusChange(option.value)}
    >
      {option.label}
    </Button>
  ));

  const liveToggle = (
    <button
      type="button"
      role="switch"
      aria-checked={liveOnly}
      onClick={() => onLiveOnlyChange(!liveOnly)}
      className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground"
    >
      <span
        className={cn(
          'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
          liveOnly ? 'bg-primary' : 'bg-inactive',
        )}
      >
        <span
          className={cn(
            'bg-card inline-block size-3 rounded-full shadow-sm transition-transform',
            liveOnly ? 'translate-x-3.5' : 'translate-x-0.5',
          )}
        />
      </span>
      {compact ? 'Hanya terkini' : 'Hanya lokasi terkini'}
    </button>
  );

  const ratingControl = (
    <label className="relative flex shrink-0 items-center">
      <select
        value={rating}
        onChange={(event) =>
          onRatingChange(event.target.value as (typeof RATING_OPTIONS)[number])
        }
        className="border-input bg-background text-foreground h-9 appearance-none rounded-md border pr-8 pl-3 text-xs font-medium"
        aria-label="Filter rating minimum"
      >
        {RATING_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {`Rating: ${option}`}
          </option>
        ))}
      </select>
      <ChevronDown className="text-muted-foreground pointer-events-none absolute right-2.5 size-3.5" />
    </label>
  );

  const compactScrollClass =
    'flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

  return (
    <div className={cn('space-y-5', compact && 'space-y-3')}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {!compact && (
            <p className="mb-3 text-xs font-bold tracking-[0.2em] text-primary uppercase">
              Lagi ingin jajan?
            </p>
          )}
          <h1
            className={cn(
              'font-bold tracking-tight text-foreground',
              compact ? 'text-2xl leading-tight' : 'text-4xl leading-[1.1] sm:text-5xl',
            )}
          >
            {compact ? 'Jajanan dekat kamu.' : 'Yang denk dekat, yang bikin pengin.'}
          </h1>
          {!compact && (
            <p className="mt-4 max-w-xl text-base text-muted-foreground">
              Temukan pedagang yang sedang berjualan di sekitarmu.
            </p>
          )}
        </div>

        <div className="relative shrink-0">
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
            <span className="bg-lime flex size-9 items-center justify-center rounded-full">
              <MapPin className="text-lime-foreground size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Lokasi saat ini
              </p>
              <p className="truncate text-sm font-semibold text-foreground">{locationLabel}</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onToggleLocation}>
              Ubah
            </Button>
          </div>

          {locationOpen && (
            <div className="absolute top-full right-0 z-40 mt-2 w-64 rounded-xl border border-border bg-card p-2 shadow-lg">
              <button
                type="button"
                onClick={onLocate}
                disabled={locating}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
              >
                {locating ? <Loader2 className="size-4 animate-spin" /> : <Crosshair className="size-4" />}
                Lokasi saya
              </button>
              <div className="my-1 border-t border-divider" />
              {KELURAHAN_OPTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onChooseKelurahan(name)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <MapPin className="size-4" />
                  {name}
                </button>
              ))}
            </div>
          )}
          {locationError && (
            <p className="mt-2 max-w-xs text-xs text-destructive">{locationError}</p>
          )}
        </div>
      </div>

      <div className="relative max-w-2xl">
        <Search className="text-muted-foreground absolute top-1/2 left-4 size-4 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Cari nama atau tau jajanan"
          aria-label="Cari nama atau tau jajanan"
          className="pl-11"
        />
      </div>

      {compact ? (
        <div className="space-y-3">
          <div className={compactScrollClass}>{categoryButtons}</div>
          <div className={compactScrollClass}>
            <span className="mr-1 shrink-0 text-xs font-semibold text-muted-foreground">
              Radius
            </span>
            {radiusButtons}
            {liveToggle}
            {ratingControl}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-2">{categoryButtons}</div>
          <div className="flex items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-muted-foreground">Radius</span>
            {radiusButtons}
          </div>
          <div className="ml-auto flex items-center gap-4">
            {liveToggle}
            {ratingControl}
          </div>
        </div>
      )}
    </div>
  );
}
