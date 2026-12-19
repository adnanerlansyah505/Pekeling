import type { Vendor, VendorCategory, VendorMenuItem, VendorReview } from '@/lib/demo-vendors';
import { PILOT_CENTER } from '@/platform/map';
import type { MenuItemRow } from '@/server/db/schema';
import { toVendorStatus } from '@/server/modules/selling-sessions/domain';
import type { SessionSummary } from '@/server/modules/selling-sessions/repository';
import { anonymizeName, formatCloseTimeWib, isMenuAvailableToday, relativeDateId } from '@/shared/format';
import { formatRupiah } from '@/shared/money';
import { hasUsableWhatsAppNumber } from '@/shared/whatsapp';
import { roundCoordinate } from './domain';
import type { ReviewView, VendorProfileView } from './repository';

/**
 * Maps database rows to the `Vendor` shape the map and detail screen already
 * consume. Keeping this shape stable is what lets the UI switch from demo data
 * to PostGIS without a component rewrite.
 */

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Project a real coordinate onto the stylised 0–100 map used by the UI. */
function project(latitude: number, longitude: number): { x: number; y: number } {
  const x = 50 + ((longitude - PILOT_CENTER.longitude) / 0.01) * 50;
  const y = 50 - ((latitude - PILOT_CENTER.latitude) / 0.01) * 50;
  return { x: clamp(x, 6, 94), y: clamp(y, 6, 94) };
}

function toMenu(rows: MenuItemRow[]): VendorMenuItem[] {
  return rows.map((row) => ({
    name: row.name,
    price: formatRupiah(row.price),
    description: row.description ?? undefined,
    isAvailableToday: isMenuAvailableToday({
      isAvailableToday: row.isAvailableToday,
      availabilityDate: row.availabilityDate,
    }),
  }));
}

function toReviews(rows: ReviewView[]): VendorReview[] {
  return rows.map((row) => ({
    id: row.id,
    author: anonymizeName(row.authorName),
    rating: row.rating,
    text: row.body ?? '',
    date: relativeDateId(row.createdAt),
  }));
}

export interface ToVendorInput {
  vendor: VendorProfileView;
  menus: MenuItemRow[];
  session: SessionSummary | null;
  index: number;
  reviews?: ReviewView[];
}

export function toVendor({ vendor, menus, session, index, reviews }: ToVendorInput): Vendor {
  const sessionState = session?.state ?? null;
  const canExposeLocation = sessionState === 'live' || sessionState === 'last_known' || sessionState === 'inactive';
  const latitude = canExposeLocation && session ? roundCoordinate(session.latitude) : PILOT_CENTER.latitude;
  const longitude = canExposeLocation && session ? roundCoordinate(session.longitude) : PILOT_CENTER.longitude;

  const reviewCount = vendor.reviewCount ?? 0;
  // PRD F9: hidden below three reviews so one five-star review cannot dominate.
  const rating = reviewCount >= 3 && vendor.rawMean !== null ? Number(vendor.rawMean) : 0;

  return {
    id: vendor.slug,
    number: index,
    name: vendor.name,
    category: (vendor.categoryGroup ?? 'Makanan') as VendorCategory,
    categoryLabel: vendor.categoryName ?? 'Lainnya',
    distanceMeters: Math.round(vendor.distanceMeters ?? 0),
    rating,
    reviewCount,
    status: session ? toVendorStatus(session.state) : 'stale',
    sessionState,
    ageSeconds: session?.ageSeconds ?? 0,
    spot:
      session?.landmark ??
      vendor.fixedSpot ??
      vendor.operatingArea ??
      'Lokasi belum diperbarui',
    closesAt: session?.expectedCloseAt ? formatCloseTimeWib(session.expectedCloseAt) : '—',
    menu: toMenu(menus),
    reviews: toReviews(reviews ?? []),
    position: project(latitude, longitude),
    coordinates: canExposeLocation && session ? { latitude, longitude } : null,
    icon: vendor.categoryGroup === 'Minuman' ? 'drink' : 'food',
    description: vendor.bio ?? undefined,
    about: vendor.about ?? undefined,
    hasWhatsapp: hasUsableWhatsAppNumber(vendor.phone),
    movement: session?.movement ?? 'unknown',
    positionMode: session?.positionMode ?? 'auto',
  };
}
