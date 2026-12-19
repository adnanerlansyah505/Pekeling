'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Star, User } from 'lucide-react';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { StartChatButton } from '@/components/chat/start-chat-button';
import { WhatsAppButton } from '@/components/chat/whatsapp-button';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { formatDistance, type Vendor } from '@/lib/demo-vendors';
import { directionsUrl } from '@/platform/map';
import { VendorDetailMap } from '@/components/search/vendor-detail-map';
import { Logo } from '@/components/brand/logo';
import { PublicHeaderActions } from '@/components/navigation/public-header-actions';
import type { PublicUser } from '@/shared/types';

interface VendorDetailClientProps {
  vendor: Vendor;
  user: PublicUser | null;
  isFavorite: boolean;
  logoutRedirect: string;
}

const CONTAINER = 'mx-auto w-full max-w-[81rem] px-6';

function StarRating({
  rating,
  count,
  size = 'sm',
}: {
  rating: number;
  count?: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const starSize = size === 'sm' ? 12 : size === 'md' ? 16 : 20;
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  return (
    <div className="flex items-center gap-1">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className="text-primary flex-shrink-0 fill-current"
          size={starSize}
          style={{
            opacity: i < fullStars ? 1 : i === fullStars && hasHalfStar ? 0.5 : 0.2,
          }}
        />
      ))}
      {count !== undefined && (
        <span className="text-foreground ml-1 text-sm font-semibold">
          {rating.toFixed(1)} ({count} ulasan)
        </span>
      )}
    </div>
  );
}

function RatingBars({ rating }: { rating: number }) {
  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const diff = Math.abs(rating - stars);
    if (diff < 0.3) return 35;
    if (diff < 0.8) return 25;
    if (diff < 1.3) return 15;
    if (diff < 1.8) return 10;
    return 5;
  });
  const max = Math.max(...distribution);

  return (
    <div className="mt-2 space-y-1.5">
      {[5, 4, 3, 2, 1].map((stars, i) => (
        <div key={stars} className="flex items-center gap-2">
          <span className="text-muted-foreground w-7 text-right text-xs">{stars}</span>
          <Star className="text-primary size-3 flex-shrink-0 fill-current" />
          <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
            <div
              className="bg-primary h-full rounded-full transition-all"
              style={{ width: `${(distribution[i] / max) * 100}%` }}
            />
          </div>
          <span className="text-muted-foreground w-10 text-right text-xs">{distribution[i]}%</span>
        </div>
      ))}
    </div>
  );
}

type ReviewItem = NonNullable<Vendor['reviews']>[number];

function ReviewCard({ review }: { review: ReviewItem }) {
  return (
    <Card className="border-divider/50">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="bg-primary/12 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
            <User className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-foreground font-medium">{review.author}</p>
              <p className="text-muted-foreground text-xs whitespace-nowrap">{review.date}</p>
            </div>
            <StarRating rating={review.rating} size="sm" />
            <p className="text-foreground mt-2 text-sm leading-relaxed">{review.text}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ExternalButton({
  href,
  variant = 'default',
  size = 'default',
  className,
  children,
}: {
  href: string;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'link' | 'lime';
  size?: 'default' | 'sm' | 'lg' | 'icon' | 'pill';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ variant, size, className }),
        'inline-flex items-center justify-center gap-2',
      )}
    >
      {children}
    </a>
  );
}

export function VendorDetailClient({
  vendor: initialVendor,
  user,
  isFavorite,
  logoutRedirect,
}: VendorDetailClientProps) {
  const [vendor, setVendor] = useState(initialVendor);
  useEffect(() => {
    setVendor(initialVendor);
  }, [initialVendor]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.get<{ vendor: Vendor }>(`/api/vendors/${encodeURIComponent(initialVendor.id)}/live`);
        if (active && res.vendor) setVendor(res.vendor);
      } catch {
        // Keep the last known snapshot.
      }
    };

    const timer = window.setInterval(() => {
      void load();
    }, 8000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [initialVendor.id]);

  const userLocation = { latitude: -6.2576, longitude: 107.1525 };
  const navLinks = [
    { label: 'Jelajah', href: '/cari', active: true },
    ...(user?.role === 'customer' ? [{ label: 'Favorit', href: '/favorit', active: false }] : []),
    { label: 'Panduan', href: '/#faq', active: false },
  ];

  return (
    <div className="bg-background flex min-h-svh flex-col">
      {/* Main Header - matches /cari page */}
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
                    ? 'bg-lime text-lime-foreground rounded-full px-4 py-2 font-semibold'
                    : 'text-muted-foreground hover:text-foreground font-medium'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            <PublicHeaderActions user={user} logoutRedirect={logoutRedirect} />
          </div>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className={`${CONTAINER} py-4`}>
        <Link
          href="/cari"
          className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm font-medium"
        >
          <ArrowLeft className="size-4" />
          Kembali ke jelajah
        </Link>
      </div>

      {/* Main Content */}
      <main className={`${CONTAINER} flex-1 pb-16`}>
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          {/* Left Column */}
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="grid gap-4 sm:grid-cols-[140px_1fr] sm:gap-6 lg:grid-cols-[200px_1fr]">
              {/* Vendor Photo */}
              <div className="bg-muted relative aspect-square w-full justify-self-start overflow-hidden rounded-xl sm:w-auto sm:max-w-none sm:justify-self-auto sm:rounded-2xl">
                <div className="from-primary/20 via-lime/30 absolute inset-0 bg-gradient-to-br to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="p-4 text-center">
                    {vendor.icon === 'food' ? (
                      <svg
                        className="text-primary/60 mx-auto size-16"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="text-primary/60 mx-auto size-16"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    )}
                    <p className="text-muted-foreground mt-2 text-xs">Foto pedagang</p>
                  </div>
                </div>
              </div>

              {/* Vendor Info */}
              <div className="flex flex-col justify-between">
                <div className="space-y-3">
                  {/* Status Badge */}
                  <Badge
                    variant={vendor.sessionState === 'live' ? 'success' : vendor.sessionState === 'last_known' ? 'secondary' : 'outline'}
                    className="gap-1.5"
                  >
                    <span
                      className={`size-1.5 rounded-full ${vendor.sessionState === 'live' ? 'bg-success' : vendor.sessionState === 'last_known' ? 'bg-warning' : 'bg-muted-foreground'}`}
                    />
                    {vendor.sessionState === 'live'
                      ? vendor.closesAt && vendor.closesAt !== '—'
                        ? `LIVE · tutup ${vendor.closesAt}`
                        : 'LIVE · sedang berjualan'
                      : vendor.sessionState === 'last_known'
                        ? `Terakhir terlihat · ${Math.max(1, Math.round(vendor.ageSeconds / 60))} mnt lalu`
                        : vendor.sessionState === 'inactive'
                          ? 'Tidak aktif'
                          : 'Tutup'}
                  </Badge>

                  {/* Title */}
                  <h1 className="text-foreground text-3xl font-bold tracking-tight">
                    {vendor.name}
                  </h1>

                  {/* Category & Location */}
                  <p className="text-muted-foreground text-sm">
                    {vendor.categoryLabel} · {vendor.spot}
                  </p>

                  {/* Rating & Distance */}
                  <div className="flex items-center gap-3 text-sm">
                    <StarRating rating={vendor.rating} count={vendor.reviewCount} />
                    <span className="text-muted-foreground">·</span>
                    <span className="text-foreground font-semibold">
                      {formatDistance(vendor.distanceMeters)} dari kamu
                    </span>
                  </div>

                  {vendor.sessionState === 'live' && vendor.movement !== 'unknown' && (
                    <div className="flex items-center gap-2 text-sm">
                      <span className={`size-2 rounded-full ${vendor.movement === 'moving' ? 'bg-primary animate-pulse' : 'bg-muted-foreground'}`} />
                      <span className="text-foreground font-medium">
                        {vendor.movement === 'moving' ? 'Sedang bergerak' : 'Berhenti'}
                      </span>
                      {vendor.positionMode === 'manual' && <span className="text-muted-foreground">· Pin manual</span>}
                    </div>
                  )}
                  {vendor.positionMode === 'manual' && !(vendor.sessionState === 'live' && vendor.movement !== 'unknown') && vendor.sessionState !== null && vendor.sessionState !== 'closed' && (
                    <p className="text-muted-foreground text-xs">Lokasi pin diatur manual oleh pedagang.</p>
                  )}

                  {/* Description */}
                  {vendor.description && (
                    <p className="text-muted-foreground max-w-lg text-sm leading-relaxed">
                      {vendor.description}
                    </p>
                  )}

                  {/* Payment note */}
                  <p className="text-muted-foreground text-xs">
                    Gratis. Pembelian dan pembayaran langsung ke pedagang.
                  </p>
                </div>

                {/* Action Buttons - top right on desktop */}
                <div className="mt-4 flex flex-wrap items-start gap-3 lg:mt-0 lg:justify-end">
                  <StartChatButton
                    vendorSlug={vendor.id}
                    viewerRole={user?.role ?? null}
                    loginNext={logoutRedirect}
                    size="default"
                    className="rounded-full"
                  />
                  {vendor.hasWhatsapp && (
                    <WhatsAppButton
                      vendorSlug={vendor.id}
                      size="default"
                      className="rounded-full"
                    />
                  )}
                  <FavoriteButton
                    vendorSlug={vendor.id}
                    initialFavorite={isFavorite}
                    viewerRole={user?.role ?? null}
                    loginNext={logoutRedirect}
                    variant="outline"
                    activeVariant="secondary"
                    size="default"
                    className="rounded-full"
                    labels={{
                      add: 'Simpan favorit',
                      remove: 'Tersimpan',
                      addAria: 'Simpan pedagang ke favorit',
                      removeAria: 'Hapus pedagang dari favorit',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Menu Section */}
            <div className="space-y-4">
              <h2 className="text-foreground text-xl font-bold tracking-tight">Menu hari ini</h2>
              <Card>
                <CardContent className="p-0">
                  <div className="divide-divider divide-y">
                    {vendor.menu.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-foreground font-semibold">{item.name}</p>
                            {!item.isAvailableToday && (
                              <Badge variant="secondary">Habis hari ini</Badge>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-muted-foreground mt-0.5 text-sm">
                              {item.description}
                            </p>
                          )}
                        </div>
                        <span className="text-foreground font-semibold whitespace-nowrap">
                          {item.price}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <p className="text-muted-foreground text-xs">
                Menu bisa habis sewaktu-waktu. Tanyakan ketersediaannya lewat chat.
              </p>
            </div>

            {/* About Section */}
            {vendor.about && (
              <div className="space-y-4">
                <h2 className="text-foreground text-xl font-bold tracking-tight">
                  Kenalan dengan {vendor.name.split(' ').pop()}
                </h2>
                <div className="space-y-3">
                  <p className="text-muted-foreground text-sm leading-relaxed">{vendor.about}</p>
                  <div className="space-y-1">
                    <p className="text-foreground text-xs font-semibold">Area berjualan</p>
                    <p className="text-muted-foreground text-sm">
                      {vendor.spot}, Cikarang Utara, Kabupaten Bekasi
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Map Section - mobile: after about, desktop: right sidebar */}
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="lg:sticky lg:top-24">
              <Card className="bg-lime/20 border-none">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-foreground text-lg font-bold">Temui di sekitar sini</h3>
                  </div>
                  <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <span className={`size-2 rounded-full ${vendor.sessionState === 'live' ? 'bg-success' : vendor.sessionState === 'last_known' ? 'bg-warning' : 'bg-muted-foreground'}`} />
                    <span>
                      {vendor.sessionState === 'live'
                        ? `Terkini · diperbarui ${vendor.ageSeconds} dtk lalu`
                        : vendor.sessionState === 'last_known'
                          ? `Terakhir terlihat · ${Math.max(1, Math.round(vendor.ageSeconds / 60))} mnt lalu`
                          : vendor.sessionState === 'inactive'
                            ? `Tidak aktif · ${Math.max(1, Math.round(vendor.ageSeconds / 60))} mnt lalu`
                            : 'Sesi jualan sudah tutup'}
                    </span>
                  </div>

                  {vendor.coordinates ? (
                    <>
                      <div className="bg-map-bg relative h-64 overflow-hidden rounded-xl">
                        <VendorDetailMap vendor={vendor} userLocation={userLocation} />
                        <div className="bg-card/90 text-muted-foreground absolute bottom-2 left-2 rounded px-2 py-1 text-[10px]">
                          Peta ilustrasi
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-foreground font-semibold">{vendor.spot}</p>
                        <p className="text-muted-foreground text-sm">
                          {formatDistance(vendor.distanceMeters)} dari lokasimu
                        </p>
                        <p className="text-muted-foreground text-sm">
                          {vendor.sessionState === 'live'
                            ? vendor.closesAt && vendor.closesAt !== '—'
                              ? `Perkiraan tutup: ${vendor.closesAt}`
                              : 'Sedang berjualan'
                            : vendor.sessionState === 'last_known'
                              ? 'Terakhir terlihat di area ini'
                              : 'Status lokasi belum diperbarui'}
                        </p>
                        {vendor.sessionState === 'live' && vendor.closesAt && vendor.closesAt !== '—' && (
                          <p className="text-muted-foreground text-xs">
                            Perkiraan mengikuti batas sesi jualan (maks. 18 jam). Pedagang bisa tutup lebih awal.
                          </p>
                        )}
                      </div>

                      <ExternalButton
                        href={directionsUrl(vendor.coordinates)}
                        variant="default"
                        size="lg"
                        className="bg-foreground hover:bg-foreground/90 text-background w-full rounded-full"
                      >
                        <span>Petunjuk arah</span>
                        <ExternalLink className="size-4" />
                      </ExternalButton>

                      <div className="border-divider space-y-2 border-t pt-4">
                        <p className="text-foreground text-xs font-semibold">Lokasi bisa berubah.</p>
                        <p className="text-muted-foreground text-xs leading-relaxed">
                          Lingkaran menunjukkan perkiraan area, bukan rute. Cek waktu pembaruan atau
                          chat sebelum berangkat.
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="border-divider bg-background/60 rounded-xl border border-dashed p-5">
                      <p className="text-foreground text-sm font-medium">Lokasi presisi tidak ditampilkan</p>
                      <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                        Pedagang ini sedang tidak dalam sesi jualan aktif. Kamu masih bisa melihat profil dan chat percakapan yang sudah ada.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Reviews Section - mobile: after map, desktop: left column row 2 */}
          <div className="border-divider space-y-6 border-t pt-8 lg:col-start-1 lg:row-start-2 lg:border-t-0 lg:pt-0">
            <div className="flex items-center justify-between">
              <h2 className="text-foreground text-xl font-bold tracking-tight">Kata pelanggan</h2>
              <span className="text-muted-foreground text-sm">{vendor.reviewCount} ulasan</span>
            </div>

            {/* Rating Summary */}
            <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
              <div className="text-center sm:text-left">
                <p className="text-foreground text-5xl font-bold">
                  {vendor.rating.toFixed(1).replace('.', ',')}
                </p>
                <StarRating rating={vendor.rating} size="md" />
                <p className="text-muted-foreground mt-1 text-xs">
                  dari {vendor.reviewCount} ulasan
                </p>
              </div>
              <div className="border-divider border-l pl-6">
                <RatingBars rating={vendor.rating} />
              </div>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap gap-2">
              <span className="border-divider text-foreground inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium">
                Rasa 18
              </span>
              <span className="border-divider text-foreground inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium">
                Harga 12
              </span>
              <span className="border-divider text-foreground inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium">
                Ramah 9
              </span>
            </div>

            {/* Login CTA */}
            <div className="bg-lime/30 rounded-2xl p-6">
              <h3 className="text-foreground font-semibold">
                Sudah bertemu {vendor.name.split(' ').pop()}?
              </h3>
              <p className="text-muted-foreground mt-1 text-sm">
                Masuk, lalu buka detail, chat, atau petunjuk arah saat berada di area jualan dalam
                24 jam terakhir untuk memberi ulasan.
              </p>
              <Button variant="outline" size="default" className="mt-4 rounded-full">
                Masuk untuk memberi ulasan
              </Button>
            </div>

            {/* Reviews List */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-foreground font-semibold">Ulasan terbaru</h3>
                <span className="text-muted-foreground text-xs">Terbaru ↓</span>
              </div>
              {(vendor.reviews ?? []).slice(0, 2).map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>

            <Button variant="outline" size="default" className="rounded-full">
              Lihat semua {vendor.reviewCount} ulasan
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
