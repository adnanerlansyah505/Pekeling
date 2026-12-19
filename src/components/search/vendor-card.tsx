'use client';

import { ArrowRight, Coffee, Star, Utensils } from 'lucide-react';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatAge, formatDistance, type Vendor } from '@/lib/demo-vendors';
import type { UserRole } from '@/shared/types';

interface VendorCardProps {
  vendor: Vendor;
  onSelect: (vendor: Vendor) => void;
  isFavorite: boolean;
  viewerRole: UserRole | null;
  loginNext: string;
  onFavoriteChange: (vendorSlug: string, favorite: boolean) => void;
}

export function VendorCard({
  vendor,
  onSelect,
  isFavorite,
  viewerRole,
  loginNext,
  onFavoriteChange,
}: VendorCardProps) {
  return (
    <Card className="hover:border-primary/40 relative p-4 transition-colors hover:shadow-md">
      <button type="button" onClick={() => onSelect(vendor)} className="w-full text-left">
        <div className="flex gap-3">
          <div className="bg-map-block flex size-14 shrink-0 items-center justify-center rounded-xl">
            {vendor.icon === 'drink' ? (
              <Coffee className="text-primary size-6" />
            ) : (
              <Utensils className="text-primary size-6" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 pr-9">
              <span className="bg-map-pin text-foreground flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold">
                {vendor.number}
              </span>
              <p className="truncate text-sm font-bold text-foreground">{vendor.name}</p>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{vendor.categoryLabel}</p>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold text-foreground">
                {formatDistance(vendor.distanceMeters)}
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Star className="text-primary size-3.5 fill-current" />
                {vendor.rating.toFixed(1)} ({vendor.reviewCount})
              </span>
            </div>
          </div>
        </div>

        <div className="border-divider mt-3 flex items-center justify-between gap-2 border-t pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={vendor.status === 'fresh' ? 'fresh' : 'stale'} className="gap-1.5">
              <span
                className={`size-1.5 rounded-full ${vendor.status === 'fresh' ? 'bg-primary' : 'bg-warning'}`}
              />
              {vendor.status === 'fresh' ? 'Terkini' : 'Terakhir'} • {formatAge(vendor.ageSeconds)}
            </Badge>
            {vendor.sessionState === 'live' && vendor.movement !== 'unknown' && (
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                <span className={`size-1.5 rounded-full ${vendor.movement === 'moving' ? 'bg-primary animate-pulse' : 'bg-muted-foreground'}`} />
                {vendor.movement === 'moving' ? 'Sedang bergerak' : 'Berhenti'}
              </span>
            )}
            {vendor.positionMode === 'manual' && vendor.sessionState !== 'closed' && vendor.sessionState !== null && (
              <span className="text-muted-foreground text-xs">Pin manual</span>
            )}
          </div>
          <span className="text-primary flex items-center gap-1 text-xs font-semibold">
            Lihat <ArrowRight className="size-3.5" />
          </span>
        </div>
      </button>

      <FavoriteButton
        vendorSlug={vendor.id}
        initialFavorite={isFavorite}
        viewerRole={viewerRole}
        loginNext={loginNext}
        showLabel={false}
        variant="ghost"
        size="icon"
        className="text-muted-foreground hover:text-primary bg-background/90 absolute top-3 right-3 z-10 size-8 rounded-full backdrop-blur"
        onToggled={(favorite) => onFavoriteChange(vendor.id, favorite)}
      />
    </Card>
  );
}
