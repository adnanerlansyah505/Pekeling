'use client';

import { useState } from 'react';
import { Bell } from 'lucide-react';
import { VendorCard } from '@/components/search/vendor-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { radiusLabel, type Vendor } from '@/lib/demo-vendors';
import type { UserRole } from '@/shared/types';
import { cn } from '@/lib/utils';

interface VendorListProps {
  vendors: Vendor[];
  radiusMetres: number;
  onSelect: (vendor: Vendor) => void;
  favoriteSlugs: ReadonlySet<string>;
  viewerRole: UserRole | null;
  loginNext: string;
  onFavoriteChange: (vendorSlug: string, favorite: boolean) => void;
  compact?: boolean;
  className?: string;
}

export function VendorList({
  vendors,
  radiusMetres,
  onSelect,
  favoriteSlugs,
  viewerRole,
  loginNext,
  onFavoriteChange,
  compact = false,
  className,
}: VendorListProps) {
  const [notifyRequested, setNotifyRequested] = useState(false);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-foreground">Pedagang terdekat</h2>
            <span className="flex items-center gap-1.5 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold text-lime-foreground">
              <span className="bg-primary size-1.5 rounded-full" />
              LIVE
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {vendors.length} pedagang dalam radius {radiusLabel(radiusMetres)}
          </p>
        </div>
      </div>

      {vendors.length > 0 ? (
        <div className={cn('space-y-3', compact && 'pb-4')}>
          {vendors.map((vendor) => (
            <VendorCard
              key={vendor.id}
              vendor={vendor}
              onSelect={onSelect}
              isFavorite={favoriteSlugs.has(vendor.id)}
              viewerRole={viewerRole}
              loginNext={loginNext}
              onFavoriteChange={onFavoriteChange}
            />
          ))}
        </div>
      ) : (
        <Card className="p-6 text-center">
          <p className="text-sm font-semibold text-foreground">
            Belum ada pedagang dalam radius {radiusLabel(radiusMetres)}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Coba jarak yang lebih jauh atau ubah filter kategori.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4 rounded-full"
            onClick={() => setNotifyRequested(true)}
          >
            <Bell />
            Aktifkan notifikasi
          </Button>
          {notifyRequested && (
            <p className="mt-3 text-[11px] text-muted-foreground">
              Notifikasi akan aktif setelah akun terhubung.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
