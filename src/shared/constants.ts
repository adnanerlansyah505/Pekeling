/** Cookie names. Shared between the BFF and middleware. */
export const ACCESS_COOKIE = 'pekeling_at';
export const REFRESH_COOKIE = 'pekeling_rt';

/** Access token lifetime in seconds (15 minutes). */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

/** Refresh token lifetime in seconds (30 days). */
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

/** OTP lifetime in seconds (5 minutes, PRD AC1). */
export const OTP_TTL_SECONDS = 5 * 60;

/** Maximum wrong attempts before an OTP is burned (PRD AC1). */
export const OTP_MAX_ATTEMPTS = 5;

/** Number of digits in an OTP code. */
export const OTP_LENGTH = 6;

/** Minimum delay between two OTPs of the same kind, per phone (60 seconds). */
export const RESEND_COOLDOWN_SECONDS = 60;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72; // bcrypt truncates beyond 72 bytes
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 80;

/** Routes that never require authentication. */
export const PUBLIC_ROUTES = [
  '/',
  '/cari',
  '/masuk',
  '/daftar',
  '/lupa-kata-sandi',
  '/lupa-kata-sandi/verifikasi',
  '/atur-ulang-kata-sandi',
  '/kirim-ulang-verifikasi',
  '/verifikasi-hp',
  '/daftar/verifikasi',
  '/daftar/pilih-akun',
  '/daftar/pedagang/usaha',
  '/daftar/pedagang/tinjauan',
  '/daftar/pedagang/selesai',
  '/daftar/pelanggan/selesai',
  '/luring',
] as const;

export const PUBLIC_ROUTE_PREFIXES = [
  '/atur-ulang-kata-sandi/',
  '/pedagang/',
] as const;

export const DEFAULT_AUTHENTICATED_ROUTE = '/beranda';
export const DEFAULT_UNAUTHENTICATED_ROUTE = '/masuk';
