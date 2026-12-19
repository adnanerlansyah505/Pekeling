import Link from 'next/link';
import { ArrowRight, Coffee, MapPin, Star, Utensils } from 'lucide-react';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatAge } from '@/lib/demo-vendors';
import type { FavoriteVendor } from '@/shared/favorites';

interface FavoriteVendorCardProps {
  vendor: FavoriteVendor;
}

function statusMeta(vendor: FavoriteVendor) {
  if (vendor.sessionState === 'live') {
    return {
      variant: 'success' as const,
      dot: 'bg-success',
      label: 'Online',
      detail: vendor.closesAt
        ? `Sedang berjualan · tutup ${vendor.closesAt}`
        : 'Sedang berjualan',
    };
  }

  if (vendor.sessionState === 'last_known' || vendor.sessionState === 'inactive') {
    return {
      variant: 'stale' as const,
      dot: 'bg-warning',
      label: 'Offline',
      detail: `Terakhir terlihat ${formatAge(vendor.ageSeconds)}`,
    };
  }

  if (vendor.sessionState === 'closed') {
    return {
      variant: 'inactive' as const,
      dot: 'bg-muted-foreground',
      label: 'Tutup',
      detail: `Sesi terakhir ${formatAge(vendor.ageSeconds)} lalu`,
    };
  }

  return {
    variant: 'outline' as const,
    dot: 'bg-muted-foreground',
    label: 'Belum berjualan',
    detail: 'Belum ada sesi jualan terbaru',
  };
}

export function FavoriteVendorCard({ vendor }: FavoriteVendorCardProps) {
  const status = statusMeta(vendor);

  return (
    <Card className="hover:border-primary/40 flex h-full flex-col p-5 transition-colors hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="bg-map-block flex size-12 shrink-0 items-center justify-center rounded-xl">
            {vendor.icon === 'drink' ? (
              <Coffee className="text-primary size-5" />
            ) : (
              <Utensils className="text-primary size-5" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-foreground truncate text-base font-bold">{vendor.name}</h2>
            <p className="text-muted-foreground mt-0.5 truncate text-xs">{vendor.categoryLabel}</p>
          </div>
        </div>

        <FavoriteButton
          vendorSlug={vendor.slug}
          initialFavorite
          viewerRole="customer"
          loginNext="/favorit"
          showLabel={false}
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-primary size-9 shrink-0 rounded-full"
          refreshOnChange
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge variant={status.variant} className="gap-1.5">
          <span className={`size-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </Badge>
        {vendor.reviewCount >= 3 ? (
          <span className="text-muted-foreground flex items-center gap-1 text-xs">
            <Star className="text-primary size-3.5 fill-current" />
            <span className="text-foreground font-semibold">{vendor.rating.toFixed(1)}</span>(
            {vendor.reviewCount})
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">Belum cukup ulasan</span>
        )}
      </div>

      <p className="text-muted-foreground mt-3 text-sm">{status.detail}</p>

      <p className="text-muted-foreground mt-2 flex items-start gap-1.5 text-sm">
        <MapPin className="text-primary mt-0.5 size-4 shrink-0" />
        <span>{vendor.area}</span>
      </p>

      <div className="border-divider mt-auto flex items-center justify-end border-t pt-4">
        <Link
          href={`/pedagang/${vendor.slug}`}
          aria-label={`Lihat pedagang ${vendor.name}`}
          className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-semibold"
        >
          Lihat pedagang
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </Card>
  );
}
