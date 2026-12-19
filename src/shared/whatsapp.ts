import { normalizePhone } from '@/shared/phone';

const DEFAULT_MESSAGE = 'Halo, saya menemukan usaha Anda di Pekeling dan ingin bertanya.';

/** Builds a wa.me URL for an Indonesian mobile number. Returns null when the number is not usable. */
export function buildWhatsAppUrl(phone: string, vendorName?: string): string | null {
  const normalized = normalizePhone(phone);
  if (!normalized) return null;

  const digits = normalized.replace(/\D/g, '');
  const message = vendorName
    ? `Halo ${vendorName}, saya menemukan usaha Anda di Pekeling dan ingin bertanya.`
    : DEFAULT_MESSAGE;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function hasUsableWhatsAppNumber(phone: string | null | undefined): boolean {
  if (!phone) return false;
  return normalizePhone(phone) !== null;
}
