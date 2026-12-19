import type { MapPoint } from '@/platform/map';

/** Presentational data only — no API or database is touched by the search screen. */
export type VendorStatus = 'fresh' | 'stale';
export type VendorCategory = 'Makanan' | 'Minuman' | 'Makanan & Minuman';

export interface VendorMenuItem {
  name: string;
  price: string;
  description?: string;
  isAvailableToday: boolean;
}

export interface VendorReview {
  id: string;
  author: string;
  avatar?: string;
  rating: number;
  text: string;
  date: string;
}

export type VendorSessionState = 'live' | 'last_known' | 'inactive' | 'closed' | null;
export type VendorMovement = 'moving' | 'stopped' | 'unknown';
export type VendorPositionMode = 'auto' | 'manual';

export interface Vendor {
  id: string;
  number: number;
  name: string;
  category: VendorCategory;
  categoryLabel: string;
  distanceMeters: number;
  rating: number;
  reviewCount: number;
  status: VendorStatus;
  sessionState: VendorSessionState;
  ageSeconds: number;
  spot: string;
  closesAt: string;
  menu: VendorMenuItem[];
  reviews?: VendorReview[];
  /** Percentage position on the stylised search map. */
  position: { x: number; y: number };
  /** Real coordinates; hidden when a session is closed. */
  coordinates: MapPoint | null;
  icon: 'food' | 'drink';
  description?: string;
  about?: string;
  /** True when the vendor has a usable WhatsApp number (resolved server-side). */
  hasWhatsapp: boolean;
  /** Customer-facing movement indicator. */
  movement: VendorMovement;
  /** Whether the public pin follows GPS automatically or was locked manually. */
  positionMode: VendorPositionMode;
}

export const RADIUS_OPTIONS = [
  { label: '500 m', value: 500 },
  { label: '1 km', value: 1000 },
  { label: '2 km', value: 2000 },
  { label: '5 km', value: 5000 },
] as const;

export const CATEGORY_OPTIONS = [
  'Semua',
  'Makanan',
  'Minuman',
  'Makanan & Minuman',
] as const;

export const RATING_OPTIONS = ['Semua', '4.0+', '4.5+'] as const;

export const KELURAHAN_OPTIONS = [
  'Cikarang Utara',
  'Cikarang Barat',
  'Cikarang Pusat',
] as const;

/** How often the nearby feed is polled while the search screen is open. */
export const NEARBY_POLL_MS = 5000;

export const DEMO_VENDORS: Vendor[] = [
  {
    id: 'siomay-pak-asep',
    number: 1,
    name: 'Siomay Pak Asep',
    category: 'Makanan',
    categoryLabel: 'Siomay & batagor',
    distanceMeters: 250,
    rating: 4.8,
    reviewCount: 23,
    status: 'fresh',
    sessionState: 'live',
    ageSeconds: 30,
    spot: 'Di depan gerbang perumahan',
    closesAt: 'hari ini, pukul 17:00 WIB (sore)',
    menu: [
      { name: 'Siomay campur', price: 'Rp10.000', description: 'Siomay, batagor, tahu, kentang, telur, kol, siram kacang', isAvailableToday: true },
      { name: 'Batagor', price: 'Rp8.000', description: 'Baso tahu goreng, siram kacang, kecap, sambal', isAvailableToday: true },
      { name: 'Es jeruk', price: 'Rp4.000', description: 'Jeruk peras segar, es batu', isAvailableToday: true },
    ],
    reviews: [
      { id: 'r1', author: 'Rina S.', rating: 5, text: 'Siomay nya enak banget, kacangnya pas nggak terlalu manis. Batagor nya kriuk. Porsi cukup buat camilan sore.', date: '2 hari lalu' },
      { id: 'r2', author: 'Dedi P.', rating: 4, text: 'Sudah langganan 2 tahun. Konsisten enak. Kadang antre lumayan lama kalau sore hari.', date: '1 minggu lalu' },
      { id: 'r3', author: 'Siti M.', rating: 5, text: 'Pak Asep ramah, pelayanannya cepet. Es jeruknya segar banget.', date: '3 minggu lalu' },
    ],
    position: { x: 28, y: 62 },
    coordinates: { latitude: -6.2568, longitude: 107.1542 },
    icon: 'food',
    hasWhatsapp: true,
    movement: 'stopped',
    positionMode: 'auto',
    description: 'Siomay & batagor khas Bandung buatan Pak Asep yang sudah puluhan tahun di Cikarang Utara. Bumbu kacang homemade, porsi pas, harga terjangkau.',
    about: 'Pak Asep mulai berjualan siomay sejak 2005. Resep warisan keluarga dari Bandung yang dijaga keasliannya. Setiap pagi Pak Asep sendiri yang membuat adonan siomay dan batagor agar tetap segar. Bumbu kacang dimasak tradisional dengan wajan tembaga biar rasa lebih gurih.',
  },
  {
    id: 'es-teh-bu-sari',
    number: 2,
    name: 'Es Teh Bu Sari',
    category: 'Minuman',
    categoryLabel: 'Es teh & kopi',
    distanceMeters: 420,
    rating: 4.6,
    reviewCount: 18,
    status: 'stale',
    sessionState: 'last_known',
    ageSeconds: 240,
    spot: 'Di sudut lapangan',
    closesAt: 'hari ini, pukul 16:30 WIB (sore)',
    menu: [
      { name: 'Es teh manis', price: 'Rp5.000', description: 'Teh manis dingin, es batu', isAvailableToday: true },
      { name: 'Kopi susu', price: 'Rp8.000', description: 'Kopi tubuk, susu kental manis, es batu', isAvailableToday: true },
    ],
    reviews: [
      { id: 'r4', author: 'Budi S.', rating: 5, text: 'Es teh manisnya pas, nggak terlalu manis. Cocok buat ngilangin dahaga setelah olahraga di lapangan.', date: '1 hari lalu' },
      { id: 'r5', author: 'Maya R.', rating: 4, text: 'Kopi susunya enak, nggak terlalu pahit. Tempatnya nyaman buat nongkrong sebentar.', date: '5 hari lalu' },
    ],
    position: { x: 68, y: 30 },
    coordinates: { latitude: -6.2551, longitude: 107.1498 },
    icon: 'drink',
    hasWhatsapp: true,
    movement: 'unknown',
    positionMode: 'auto',
    description: 'Es teh & kopi khas Bu Sari yang sudah jadi langganan warga sekitar lapangan. Teh manisnya pas, kopi tubuknya kental.',
    about: 'Bu Sari sudah berjualan di sudut lapangan ini sejak 2010. Tehnya dibrew manual pake teh celup berkualitas, gula pasir yang diukur biar pas. Kopi tubuknya dari biji lokal yang disangrai sendiri.',
  },
  {
    id: 'bakso-mang-ujang',
    number: 3,
    name: 'Bakso Mang Ujang',
    category: 'Makanan & Minuman',
    categoryLabel: 'Bakso & mie ayam',
    distanceMeters: 680,
    rating: 4.7,
    reviewCount: 31,
    status: 'fresh',
    sessionState: 'live',
    ageSeconds: 45,
    spot: 'Depan mini market',
    closesAt: 'hari ini, pukul 18:00 WIB (sore)',
    menu: [
      { name: 'Bakso campur', price: 'Rp12.000', description: 'Bakso, mie, tahu, pangsit, sawi, kuah kaldu sapi', isAvailableToday: true },
      { name: 'Mie ayam', price: 'Rp11.000', description: 'Mie, ayam cincang, bakso, pangsit, sawi, kuah', isAvailableToday: true },
      { name: 'Es teh', price: 'Rp4.000', description: 'Teh manis dingin, es batu', isAvailableToday: true },
    ],
    reviews: [
      { id: 'r6', author: 'Andi W.', rating: 5, text: 'Bakso nya kenyal banget, kuahnya gurih nggak pakai MSG berlebihan. Mie ayam juga enak.', date: '3 hari lalu' },
      { id: 'r7', author: 'Rina K.', rating: 4, text: 'Sudah langganan sejak SMA. Porsi masih gede kayak dulu. Mang Ujang ramah.', date: '2 minggu lalu' },
      { id: 'r8', author: 'Tommy L.', rating: 5, text: 'Bakso campur favoritku. Pangsit gorengnya renyah. Kuah kaldu sapi beneran.', date: '1 bulan lalu' },
    ],
    position: { x: 48, y: 24 },
    coordinates: { latitude: -6.2594, longitude: 107.1512 },
    icon: 'food',
    hasWhatsapp: true,
    movement: 'moving',
    positionMode: 'auto',
    description: 'Bakso & mie ayam khas Mang Ujang. Bakso kenyal buatan sendiri, kuah kaldu sapi asli, porsi melimpah.',
    about: 'Mang Ujang anak kedua dari pedagang bakso legendaris di Cikarang. Respek warisan ayahnya, bakso dibuat manual setiap pagi tanpa pengembang. Kuah kaldu sapi dimasak 6 jam biar bening dan gurih alami.',
  },
];

export function formatDistance(metres: number): string {
  if (metres < 1000) return `+${metres} m`;
  return `+${(metres / 1000).toFixed(1).replace(/\.0$/, '')} km`;
}

export function formatAge(seconds: number): string {
  if (seconds < 60) return `${seconds} dtk lalu`;
  return `${Math.round(seconds / 60)} mnt lalu`;
}

export function radiusLabel(metres: number): string {
  return RADIUS_OPTIONS.find((option) => option.value === metres)?.label ?? `${metres} m`;
}
