import type { SalesEntryRow } from '@/server/db/schema';
import { formatTimeWib } from '@/shared/format';
import { formatRupiah } from '@/shared/money';
import type { SalesDaySummary, SalesEntryDto, SalesHourBucket } from '@/shared/sales';
import type { SalesHourRow, SalesSummaryRow } from './repository';

export function toSalesEntryDto(row: SalesEntryRow): SalesEntryDto {
  const amount = Number(row.amount);
  return {
    id: row.id,
    amount: Number.isFinite(amount) ? amount : 0,
    amountLabel: formatRupiah(row.amount),
    quantity: row.quantity,
    note: row.note,
    recordedAt: row.recordedAt.toISOString(),
    timeLabel: formatTimeWib(row.recordedAt),
  };
}

export function toSalesEntryDtos(rows: SalesEntryRow[]): SalesEntryDto[] {
  return rows.map(toSalesEntryDto);
}

function toHourBucket(row: SalesHourRow): SalesHourBucket {
  return {
    hour: row.hour,
    revenue: Number(row.revenue) || 0,
    transactionCount: row.count,
    quantity: row.quantity,
  };
}

export function toHourlyBuckets(rows: SalesHourRow[]): SalesHourBucket[] {
  const byHour = new Map(rows.map((row) => [row.hour, toHourBucket(row)]));
  return Array.from({ length: 24 }, (_, hour) => {
    return (
      byHour.get(hour) ?? {
        hour,
        revenue: 0,
        transactionCount: 0,
        quantity: 0,
      }
    );
  });
}

export function pickBusiestHour(buckets: SalesHourBucket[]): SalesHourBucket | null {
  let best: SalesHourBucket | null = null;
  for (const bucket of buckets) {
    if (bucket.transactionCount === 0 && bucket.revenue === 0 && bucket.quantity === 0) continue;
    if (!best) {
      best = bucket;
      continue;
    }
    if (bucket.revenue > best.revenue) {
      best = bucket;
      continue;
    }
    if (bucket.revenue === best.revenue && bucket.transactionCount > best.transactionCount) {
      best = bucket;
      continue;
    }
    if (
      bucket.revenue === best.revenue &&
      bucket.transactionCount === best.transactionCount &&
      bucket.quantity > best.quantity
    ) {
      best = bucket;
    }
  }
  return best;
}

export function formatHourRange(hour: number): string {
  const start = String(hour).padStart(2, '0');
  const end = String((hour + 1) % 24).padStart(2, '0');
  return `${start}.00–${end}.00`;
}

export function toSalesDaySummary(
  row: SalesSummaryRow,
  hourlyRows: SalesHourRow[],
): SalesDaySummary {
  const revenue = Number(row.total) || 0;
  const transactionCount = row.count;
  const quantityTotal = row.quantity;
  const average = transactionCount > 0 ? Math.round(revenue / transactionCount) : 0;
  const busiest = pickBusiestHour(toHourlyBuckets(hourlyRows));

  return {
    revenue,
    revenueLabel: formatRupiah(revenue),
    transactionCount,
    quantityTotal,
    average,
    averageLabel: formatRupiah(average),
    busiestHour: busiest?.hour ?? null,
    busiestHourLabel: busiest ? formatHourRange(busiest.hour) : 'Belum ada data',
  };
}

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildSalesCsv(rows: SalesEntryRow[]): string {
  const header = ['Waktu', 'Nominal (Rp)', 'Porsi', 'Catatan'];
  const lines = rows.map((row) => {
    const time = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(row.recordedAt);
    const amount = Number(row.amount);
    return [
      csvEscape(time),
      csvEscape(String(Number.isFinite(amount) ? Math.round(amount) : 0)),
      csvEscape(String(row.quantity)),
      csvEscape(row.note ?? ''),
    ].join(',');
  });

  return `\uFEFF${[header.join(','), ...lines].join('\n')}\n`;
}
