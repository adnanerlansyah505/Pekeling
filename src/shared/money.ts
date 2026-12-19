/**
 * Money helpers.
 *
 * The database stores Rupiah with sen (`numeric(12,2)`); the UI formats it.
 * Keep arithmetic in the service layer and only format here.
 */

export function formatRupiah(value: string | number): string {
  const amount = typeof value === 'string' ? Number(value) : value;
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasFraction = Math.round(safe * 100) % 100 !== 0;

  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safe);

  return `Rp${formatted}`;
}
