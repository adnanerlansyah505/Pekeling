'use client';

import { Clock, ExternalLink, MapPin, Star, X } from 'lucide-react';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { StartChatButton } from '@/components/chat/start-chat-button';
import { WhatsAppButton } from '@/components/chat/whatsapp-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatAge, formatDistance, type Vendor } from '@/lib/demo-vendors';
import { directionsUrl } from '@/platform/map';
import type { UserRole } from '@/shared/types';

interface VendorDetailProps {
  vendor: Vendor;
  onClose: () => void;
  isFavorite: boolean;
  viewerRole: UserRole | null;
  loginNext: string;
  onFavoriteChange: (vendorSlug: string, favorite: boolean) => void;
}

export function VendorDetail({
  vendor,
  onClose,
  isFavorite,
  viewerRole,
  loginNext,
  onFavoriteChange,
}: VendorDetailProps) {

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-foreground/25 sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <Card
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Detail ${vendor.name}`}
      >
        <div className="border-b border-divider p-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="bg-map-pin text-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                {vendor.number}
              </span>
              <div>
                <h2 className="text-lg leading-tight font-bold tracking-tight text-foreground">
                  {vendor.name}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{vendor.categoryLabel}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={onClose}
              aria-label="Tutup detail"
            >
              <X />
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge variant={vendor.sessionState === 'live' ? 'fresh' : vendor.sessionState === 'last_known' ? 'stale' : 'outline'} className="gap-1.5">
              <span
                className={`size-1.5 rounded-full ${vendor.sessionState === 'live' ? 'bg-primary' : vendor.sessionState === 'last_known' ? 'bg-warning' : 'bg-muted-foreground'}`}
              />
              {vendor.sessionState === 'live' ? 'LIVE' : vendor.sessionState === 'last_known' ? 'Terakhir terlihat' : vendor.sessionState === 'inactive' ? 'Tidak aktif' : 'Tutup'} • {formatAge(vendor.ageSeconds)}
            </Badge>
            <span className="flex items-center gap-1 text-xs font-semibold text-foreground">
              <Star className="size-3.5 fill-current text-primary" />
              {vendor.rating.toFixed(1)} ({vendor.reviewCount} ulasan)
            </span>
            <span className="text-xs font-semibold text-foreground">
              {formatDistance(vendor.distanceMeters)}
            </span>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              {vendor.spot}
            </p>
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              {vendor.closesAt && vendor.closesAt !== '—'
                ? `Perkiraan tutup: ${vendor.closesAt}`
                : 'Perkiraan tutup belum tersedia'}
            </p>
            {vendor.sessionState === 'live' && vendor.movement !== 'unknown' && (
              <p className="flex items-center gap-2">
                <span className={`size-2 rounded-full ${vendor.movement === 'moving' ? 'bg-primary animate-pulse' : 'bg-muted-foreground'}`} />
                <span className="text-foreground font-medium">
                  {vendor.movement === 'moving' ? 'Sedang bergerak' : 'Berhenti'}
                </span>
                {vendor.positionMode === 'manual' && <span className="text-muted-foreground">· Pin manual</span>}
              </p>
            )}
            {vendor.positionMode === 'manual' && !(vendor.sessionState === 'live' && vendor.movement !== 'unknown') && vendor.sessionState !== null && vendor.sessionState !== 'closed' && (
              <p className="text-xs text-muted-foreground">Lokasi pin diatur manual oleh pedagang.</p>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Menu hari ini
            </p>
            <div className="divide-y divide-divider rounded-xl border border-divider bg-muted/40">
              {vendor.menu.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <span className="text-foreground">{item.name}</span>
                    {!item.isAvailableToday && (
                      <p className="text-muted-foreground mt-0.5 text-xs">Habis hari ini</p>
                    )}
                  </div>
                  <span className="text-foreground font-semibold whitespace-nowrap">{item.price}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {vendor.coordinates && (
              <Button asChild variant="default" className="w-full">
                <a
                  href={directionsUrl(vendor.coordinates)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink />
                  Petunjuk arah
                </a>
              </Button>
            )}
            <div className="flex flex-wrap gap-2">
              <div className="min-w-0 flex-1">
                <StartChatButton
                  vendorSlug={vendor.id}
                  viewerRole={viewerRole}
                  loginNext={loginNext}
                  className="w-full"
                  fullWidth
                  label="Chat"
                />
              </div>
              {vendor.hasWhatsapp && (
                <div className="min-w-0 flex-1">
                  <WhatsAppButton
                    vendorSlug={vendor.id}
                    className="w-full"
                    fullWidth
                    label="WhatsApp"
                  />
                </div>
              )}
            </div>
          </div>

          <FavoriteButton
            vendorSlug={vendor.id}
            initialFavorite={isFavorite}
            viewerRole={viewerRole}
            loginNext={loginNext}
            variant="ghost"
            showLabel
            labels={{
              add: 'Simpan ke favorit',
              remove: 'Hapus dari favorit',
              addAria: 'Simpan pedagang ini ke favorit',
              removeAria: 'Hapus pedagang ini dari favorit',
            }}
            className="w-full"
            onToggled={(favorite) => onFavoriteChange(vendor.id, favorite)}
          />
        </div>
      </Card>
    </div>
  );
}
