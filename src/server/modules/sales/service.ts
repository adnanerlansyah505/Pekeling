import { ApiError } from '@/server/http/errors';
import { findOpenSessionByVendor } from '@/server/modules/selling-sessions/repository';
import { findVendorByUserId } from '@/server/modules/vendors/repository';
import { isValidWibDate, todayWib, wibDayBounds } from '@/shared/format';
import { formatRupiah } from '@/shared/money';
import { paginationMeta } from '@/shared/pagination';
import type { VendorSalesDay, VendorTodaySalesSummary, SalesSessionContext } from '@/shared/sales';
import { SALES_PAGE_SIZE } from '@/shared/sales';
import type { SalesEntryRow } from '@/server/db/schema';
import {
  buildSalesCsv,
  toHourlyBuckets,
  toSalesDaySummary,
  toSalesEntryDtos,
  toSalesEntryDto,
} from './presenter';
import * as repo from './repository';

export interface RecordSaleInput {
  amount: number;
  quantity?: number;
  note?: string | null;
  clientUuid: string;
}

async function requireVendorProfile(userId: string) {
  const vendor = await findVendorByUserId(userId);
  if (!vendor) {
    throw new ApiError('NOT_FOUND', 'Profil usaha belum ditemukan. Lengkapi pendaftaran usaha dulu.');
  }
  return vendor;
}

function normalizeDate(date: string | undefined, today: string): string {
  const value = date ?? today;
  if (!isValidWibDate(value)) {
    throw new ApiError('BAD_REQUEST', 'Tanggal tidak valid.');
  }
  if (value > today) {
    throw new ApiError('BAD_REQUEST', 'Tanggal tidak boleh di masa depan.');
  }
  return value;
}

function toSessionContext(
  session: Awaited<ReturnType<typeof findOpenSessionByVendor>>,
): SalesSessionContext | null {
  if (!session) return null;
  return {
    state: session.state,
    landmark: session.landmark,
    expectedCloseAt: session.expectedCloseAt?.toISOString() ?? null,
  };
}

export async function getVendorSalesDay(
  userId: string,
  input: { date?: string; page?: number; pageSize?: number },
): Promise<VendorSalesDay & { vendorId: string; vendorName: string }> {
  const vendor = await requireVendorProfile(userId);
  const today = todayWib();
  const date = normalizeDate(input.date, today);
  const range = wibDayBounds(date);
  const requestedPage = input.page ?? 1;
  const pageSize = input.pageSize ?? SALES_PAGE_SIZE;

  const [totalItems, summaryRow, hourlyRows, session] = await Promise.all([
    repo.countSalesForDay(vendor.vendorId, range),
    repo.salesSummaryForRange(vendor.vendorId, range),
    repo.hourlySalesForDay(vendor.vendorId, range),
    findOpenSessionByVendor(vendor.vendorId),
  ]);

  const pagination = paginationMeta(totalItems, requestedPage, pageSize);
  const rows = await repo.listSalesForDay(vendor.vendorId, range, {
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize,
  });

  return {
    vendorId: vendor.vendorId,
    vendorName: vendor.name,
    date,
    today,
    isToday: date === today,
    summary: toSalesDaySummary(summaryRow, hourlyRows),
    hourly: toHourlyBuckets(hourlyRows),
    entries: toSalesEntryDtos(rows),
    pagination,
    session: toSessionContext(session),
  };
}

export async function getVendorSalesDayOrNull(
  userId: string,
  input: { date?: string; page?: number; pageSize?: number },
): Promise<(VendorSalesDay & { vendorId: string; vendorName: string }) | null> {
  const vendor = await findVendorByUserId(userId);
  if (!vendor) return null;

  const today = todayWib();
  const rawDate = input.date ?? today;
  const date = isValidWibDate(rawDate) && rawDate <= today ? rawDate : today;
  const range = wibDayBounds(date);
  const requestedPage = input.page ?? 1;
  const pageSize = input.pageSize ?? SALES_PAGE_SIZE;

  const [totalItems, summaryRow, hourlyRows, session] = await Promise.all([
    repo.countSalesForDay(vendor.vendorId, range),
    repo.salesSummaryForRange(vendor.vendorId, range),
    repo.hourlySalesForDay(vendor.vendorId, range),
    findOpenSessionByVendor(vendor.vendorId),
  ]);

  const pagination = paginationMeta(totalItems, requestedPage, pageSize);
  const rows = await repo.listSalesForDay(vendor.vendorId, range, {
    limit: pagination.pageSize,
    offset: (pagination.page - 1) * pagination.pageSize,
  });

  return {
    vendorId: vendor.vendorId,
    vendorName: vendor.name,
    date,
    today,
    isToday: date === today,
    summary: toSalesDaySummary(summaryRow, hourlyRows),
    hourly: toHourlyBuckets(hourlyRows),
    entries: toSalesEntryDtos(rows),
    pagination,
    session: toSessionContext(session),
  };
}

export async function recordVendorSale(userId: string, input: RecordSaleInput) {
  const vendor = await requireVendorProfile(userId);
  const session = await findOpenSessionByVendor(vendor.vendorId);

  const existing = await repo.findSaleByClientUuid(vendor.vendorId, input.clientUuid);
  if (existing) return toSalesEntryDto(existing);

  const activeSessionId =
    session && session.state !== 'closed' ? session.sessionId : null;

  const inserted = await repo.insertSale({
    vendorId: vendor.vendorId,
    sessionId: activeSessionId,
    amount: input.amount.toFixed(2),
    quantity: input.quantity ?? 1,
    note: input.note?.trim() || null,
    clientUuid: input.clientUuid,
  });

  if (!inserted) {
    const row = await repo.findSaleByClientUuid(vendor.vendorId, input.clientUuid);
    if (row) return toSalesEntryDto(row);
    throw new ApiError('INTERNAL_ERROR');
  }

  return toSalesEntryDto(inserted);
}

export async function exportVendorSalesCsv(
  userId: string,
  input: { date?: string },
): Promise<{ filename: string; csv: string; date: string }> {
  const vendor = await requireVendorProfile(userId);
  const today = todayWib();
  const date = normalizeDate(input.date, today);
  const range = wibDayBounds(date);
  const rows = await repo.listAllSalesForDay(vendor.vendorId, range);
  return {
    date,
    filename: `catatan-penjualan-${date}.csv`,
    csv: buildSalesCsv(rows),
  };
}

export async function getTodayVendorSalesSummary(userId: string): Promise<VendorTodaySalesSummary | null> {
  const vendor = await findVendorByUserId(userId);
  if (!vendor) return null;

  const today = todayWib();
  const range = wibDayBounds(today);
  const [summaryRow, rows] = await Promise.all([
    repo.salesSummaryForRange(vendor.vendorId, range),
    repo.listSalesForDay(vendor.vendorId, range, { limit: 3, offset: 0 }),
  ]);

  const revenue = Number(summaryRow.total) || 0;
  return {
    revenue,
    revenueLabel: formatRupiah(revenue),
    transactionCount: summaryRow.count,
    quantityTotal: summaryRow.quantity,
    recentEntries: toSalesEntryDtos(rows),
  };
}

/** Existing lower-level API kept for compatibility. */
export async function recordSale(
  vendorId: string,
  input: {
    sessionId?: string | null;
    amount: string | number;
    quantity?: number;
    note?: string | null;
    clientUuid: string;
  },
): Promise<SalesEntryRow> {
  const existing = await repo.findSaleByClientUuid(vendorId, input.clientUuid);
  if (existing) return existing;

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError('VALIDATION_ERROR', 'Nominal penjualan harus lebih dari 0.');
  }

  const quantity = input.quantity ?? 0;
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new ApiError('VALIDATION_ERROR', 'Jumlah item tidak valid.');
  }

  const inserted = await repo.insertSale({
    vendorId,
    sessionId: input.sessionId ?? null,
    amount: amount.toFixed(2),
    quantity,
    note: input.note ?? null,
    clientUuid: input.clientUuid,
  });

  if (!inserted) {
    const row = await repo.findSaleByClientUuid(vendorId, input.clientUuid);
    if (row) return row;
    throw new ApiError('INTERNAL_ERROR');
  }

  return inserted;
}

export async function listSales(vendorId: string, limit = 50) {
  return repo.listSales(vendorId, limit);
}

export async function summary(vendorId: string, days = 1) {
  return repo.salesSummary(vendorId, days);
}
