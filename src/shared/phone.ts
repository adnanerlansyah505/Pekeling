/**
 * Indonesian mobile number helpers.
 *
 * The database stores E.164 (`+628...`). The UI shows a `+62` prefix, so the
 * value coming from the form is usually national digits (`812...`).
 */

const NATIONAL_MOBILE = /^8[1-9][0-9]{7,10}$/;

/** Returns E.164, or null when the input is not a valid Indonesian mobile. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');

  let national: string;
  if (digits.startsWith('62')) national = digits.slice(2);
  else if (digits.startsWith('0')) national = digits.slice(1);
  else national = digits;

  if (!NATIONAL_MOBILE.test(national)) return null;
  return `+62${national}`;
}

/** National digits for the `+62` input prefix, e.g. `+62812...` -> `812...`. */
export function toNationalPhone(input: string): string {
  const digits = input.replace(/\D/g, '');

  if (digits.startsWith('62')) return digits.slice(2).replace(/^0+/, '');
  if (digits.startsWith('0')) return digits.slice(1);
  return digits;
}

/** Human-readable form for the settings screen, e.g. `+62 812-3456-7890`. */
export function formatPhone(phone: string): string {
  if (!phone.startsWith('+62')) return phone;
  const national = phone.slice(3);
  const grouped = national.replace(/^(\d{3})(\d{3,4})(\d+)$/, '$1-$2-$3');
  return `+62 ${grouped}`;
}

/** Last four digits, used in logs and notification copy. */
export function phoneSuffix(phone: string): string {
  return phone.slice(-4);
}
