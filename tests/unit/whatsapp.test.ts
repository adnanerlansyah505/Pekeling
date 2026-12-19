import { describe, expect, it } from 'vitest';
import { buildWhatsAppUrl, hasUsableWhatsAppNumber } from '@/shared/whatsapp';

describe('buildWhatsAppUrl', () => {
  it('builds a wa.me URL for a valid Indonesian number', () => {
    expect(buildWhatsAppUrl('+6281234567890', 'Siomay Pak Asep')).toBe(
      'https://wa.me/6281234567890?text=Halo%20Siomay%20Pak%20Asep%2C%20saya%20menemukan%20usaha%20Anda%20di%20Pekeling%20dan%20ingin%20bertanya.',
    );
  });

  it('returns null for an invalid number', () => {
    expect(buildWhatsAppUrl('12345', 'Toko')).toBeNull();
  });
});

describe('hasUsableWhatsAppNumber', () => {
  it('returns true for a valid E.164 Indonesian mobile number', () => {
    expect(hasUsableWhatsAppNumber('+6281234567890')).toBe(true);
  });

  it('returns false for empty or invalid values', () => {
    expect(hasUsableWhatsAppNumber(null)).toBe(false);
    expect(hasUsableWhatsAppNumber(undefined)).toBe(false);
    expect(hasUsableWhatsAppNumber('0212345')).toBe(false);
  });
});
