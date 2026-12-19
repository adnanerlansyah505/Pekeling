import { describe, expect, it } from 'vitest';
import { canCustomerSend, messagePreview, sendDisabledReason, vendorStatusLabel } from '@/server/modules/chat/presenter';

describe('chat rules', () => {
  it('allows customers to send only when vendor is live or last known', () => {
    expect(canCustomerSend('live')).toBe(true);
    expect(canCustomerSend('last_known')).toBe(true);
    expect(canCustomerSend('inactive')).toBe(false);
    expect(canCustomerSend('closed')).toBe(false);
    expect(canCustomerSend('none')).toBe(false);
  });

  it('returns a clear reason when customer cannot send because vendor is closed', () => {
    expect(sendDisabledReason('customer', 'closed', 'open')).toContain('Pedagang sudah tutup');
    expect(sendDisabledReason('customer', 'live', 'open')).toBeNull();
    expect(sendDisabledReason('vendor', 'closed', 'open')).toBeNull();
  });

  it('blocks sending for blocked conversations', () => {
    expect(sendDisabledReason('vendor', 'live', 'blocked')).toContain('diblokir');
  });

  it('formats vendor status labels', () => {
    expect(vendorStatusLabel('live')).toBe('Sedang jualan');
    expect(vendorStatusLabel('last_known')).toBe('Terakhir terlihat');
    expect(vendorStatusLabel('closed')).toBe('Sedang tutup');
  });

  it('creates a compact message preview', () => {
    expect(messagePreview('  Halo   pak  ')).toBe('Halo pak');
    expect(messagePreview('a'.repeat(90), 10)).toBe('aaaaaaaaa…');
  });
});
