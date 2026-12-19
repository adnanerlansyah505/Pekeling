import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { salesEntries, type SalesEntryRow } from '@/server/db/schema';

export interface SalesDayRange {
  start: Date;
  end: Date;
}

export interface SalesSummaryRow {
  total: string;
  count: number;
  quantity: number;
}

export interface SalesHourRow {
  hour: number;
  revenue: string;
  count: number;
  quantity: number;
}

export async function findSaleByClientUuid(
  vendorId: string,
  clientUuid: string,
): Promise<SalesEntryRow | null> {
  const [row] = await getDb()
    .select()
    .from(salesEntries)
    .where(and(eq(salesEntries.vendorId, vendorId), eq(salesEntries.clientUuid, clientUuid)))
    .limit(1);
  return row ?? null;
}

/** Returns null when the client UUID was already used (idempotent retry). */
export async function insertSale(input: {
  vendorId: string;
  sessionId?: string | null;
  amount: string;
  quantity: number;
  note?: string | null;
  clientUuid: string;
}): Promise<SalesEntryRow | null> {
  const [row] = await getDb()
    .insert(salesEntries)
    .values(input)
    .onConflictDoNothing({
      target: [salesEntries.vendorId, salesEntries.clientUuid],
    })
    .returning();
  return row ?? null;
}

export async function listSales(vendorId: string, limit = 50): Promise<SalesEntryRow[]> {
  return getDb()
    .select()
    .from(salesEntries)
    .where(eq(salesEntries.vendorId, vendorId))
    .orderBy(desc(salesEntries.recordedAt), desc(salesEntries.id))
    .limit(limit);
}

export async function listSalesForDay(
  vendorId: string,
  range: SalesDayRange,
  options: { limit: number; offset: number },
): Promise<SalesEntryRow[]> {
  return getDb()
    .select()
    .from(salesEntries)
    .where(
      and(
        eq(salesEntries.vendorId, vendorId),
        gte(salesEntries.recordedAt, range.start),
        lt(salesEntries.recordedAt, range.end),
      ),
    )
    .orderBy(desc(salesEntries.recordedAt), desc(salesEntries.id))
    .limit(options.limit)
    .offset(options.offset);
}

export async function listAllSalesForDay(
  vendorId: string,
  range: SalesDayRange,
): Promise<SalesEntryRow[]> {
  return getDb()
    .select()
    .from(salesEntries)
    .where(
      and(
        eq(salesEntries.vendorId, vendorId),
        gte(salesEntries.recordedAt, range.start),
        lt(salesEntries.recordedAt, range.end),
      ),
    )
    .orderBy(desc(salesEntries.recordedAt), desc(salesEntries.id));
}

export async function countSalesForDay(vendorId: string, range: SalesDayRange): Promise<number> {
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(salesEntries)
    .where(
      and(
        eq(salesEntries.vendorId, vendorId),
        gte(salesEntries.recordedAt, range.start),
        lt(salesEntries.recordedAt, range.end),
      ),
    );
  return row?.total ?? 0;
}

export async function salesSummaryForRange(
  vendorId: string,
  range: SalesDayRange,
): Promise<SalesSummaryRow> {
  const [row] = await getDb()
    .select({
      total: sql<string>`coalesce(sum(${salesEntries.amount}), 0)::numeric(12, 2)`,
      count: sql<number>`count(*)::int`,
      quantity: sql<number>`coalesce(sum(${salesEntries.quantity}), 0)::int`,
    })
    .from(salesEntries)
    .where(
      and(
        eq(salesEntries.vendorId, vendorId),
        gte(salesEntries.recordedAt, range.start),
        lt(salesEntries.recordedAt, range.end),
      ),
    );

  return {
    total: row?.total ?? '0',
    count: row?.count ?? 0,
    quantity: row?.quantity ?? 0,
  };
}

export async function hourlySalesForDay(
  vendorId: string,
  range: SalesDayRange,
): Promise<SalesHourRow[]> {
  const hour = sql<number>`EXTRACT(HOUR FROM (${salesEntries.recordedAt} AT TIME ZONE 'Asia/Jakarta'))::int`;

  return getDb()
    .select({
      hour,
      revenue: sql<string>`coalesce(sum(${salesEntries.amount}), 0)::numeric(12, 2)`,
      count: sql<number>`count(*)::int`,
      quantity: sql<number>`coalesce(sum(${salesEntries.quantity}), 0)::int`,
    })
    .from(salesEntries)
    .where(
      and(
        eq(salesEntries.vendorId, vendorId),
        gte(salesEntries.recordedAt, range.start),
        lt(salesEntries.recordedAt, range.end),
      ),
    )
    .groupBy(hour)
    .orderBy(hour);
}

/** Legacy rolling window summary (kept for compatibility). */
export async function salesSummary(
  vendorId: string,
  days = 1,
): Promise<{ total: string; count: number; quantity: number }> {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [row] = await getDb()
    .select({
      total: sql<string>`coalesce(sum(${salesEntries.amount}), 0)::numeric(12, 2)`,
      count: sql<number>`count(*)::int`,
      quantity: sql<number>`coalesce(sum(${salesEntries.quantity}), 0)::int`,
    })
    .from(salesEntries)
    .where(and(eq(salesEntries.vendorId, vendorId), gte(salesEntries.recordedAt, cutoff)));

  return {
    total: row?.total ?? '0',
    count: row?.count ?? 0,
    quantity: row?.quantity ?? 0,
  };
}
