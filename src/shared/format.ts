/** Small formatting helpers shared by presenters and server components. */

const WIB_TIME_ZONE = 'Asia/Jakarta';

const WIB_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidWibDate(value: string): boolean {
  if (!WIB_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Current local date in Asia/Jakarta as `YYYY-MM-DD` (matches Postgres `date`). */
export function todayWib(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** UTC bounds for a WIB calendar day: [start, end). */
export function wibDayBounds(dateStr: string): { start: Date; end: Date } {
  const start = new Date(`${dateStr}T00:00:00+07:00`);
  const [year, month, day] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const nextStr = next.toISOString().slice(0, 10);
  const end = new Date(`${nextStr}T00:00:00+07:00`);
  return { start, end };
}

export function shiftWibDate(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function formatWibDateLong(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00+07:00`);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: WIB_TIME_ZONE,
  }).format(date);
}

export function formatWibDateShort(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00+07:00`);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: WIB_TIME_ZONE,
  }).format(date);
}

/**
 * A vendor's "habis hari ini" choice resets automatically on the next local day.
 * When no date was recorded, the menu is treated as available.
 */
export function isMenuAvailableToday(
  input: { isAvailableToday: boolean; availabilityDate: string | null },
  now: Date = new Date(),
): boolean {
  if (!input.availabilityDate) return true;
  return input.availabilityDate === todayWib(now) ? input.isAvailableToday : true;
}

export function anonymizeName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Anonim';
  if (parts.length === 1) return parts[0]!;
  return `${parts[0]} ${parts[parts.length - 1]![0]}.`;
}

export function relativeDateId(date: Date, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - date.getTime()) / 86_400_000);
  if (days <= 0) return 'hari ini';
  if (days === 1) return '1 hari lalu';
  if (days < 7) return `${days} hari lalu`;
  if (days < 30) return `${Math.floor(days / 7)} minggu lalu`;
  return `${Math.floor(days / 30)} bulan lalu`;
}

function wibDateTimeParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: WIB_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = Number(get('hour'));
  const minute = Number(get('minute'));
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour,
    minute,
    time24: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

function wibPeriodLabel(hour: number): string {
  if (hour === 0) return 'malam';
  if (hour >= 1 && hour <= 4) return 'dini hari';
  if (hour >= 5 && hour <= 10) return 'pagi';
  if (hour >= 11 && hour <= 14) return 'siang';
  if (hour >= 15 && hour <= 18) return 'sore';
  return 'malam';
}

/** `17:00` in Asia/Jakarta, matching the existing UI copy. */
export function formatTimeWib(date: Date): string {
  return wibDateTimeParts(date).time24;
}

/**
 * Human-friendly close-time label for a selling session.
 * Includes day context and period so "02:21" is not ambiguous.
 */
export function formatCloseTimeWib(date: Date, now: Date = new Date()): string {
  const target = wibDateTimeParts(date);
  const nowDate = todayWib(now);

  let dayLabel = 'hari ini';
  if (target.date === nowDate) dayLabel = 'hari ini';
  else if (target.date === shiftWibDate(nowDate, 1)) dayLabel = 'besok';
  else if (target.date === shiftWibDate(nowDate, -1)) dayLabel = 'kemarin';

  const period = wibPeriodLabel(target.hour);
  return `${dayLabel}, pukul ${target.time24} WIB (${period})`;
}
