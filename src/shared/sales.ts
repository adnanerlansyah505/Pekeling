import type { PaginationMeta } from './pagination';

export interface SalesEntryDto {
  id: string;
  amount: number;
  amountLabel: string;
  quantity: number;
  note: string | null;
  recordedAt: string;
  timeLabel: string;
}

export interface SalesDaySummary {
  revenue: number;
  revenueLabel: string;
  transactionCount: number;
  quantityTotal: number;
  average: number;
  averageLabel: string;
  busiestHour: number | null;
  busiestHourLabel: string;
}

export interface SalesHourBucket {
  hour: number;
  revenue: number;
  transactionCount: number;
  quantity: number;
}

export interface SalesSessionContext {
  state: 'live' | 'last_known' | 'inactive' | 'closed';
  landmark: string | null;
  expectedCloseAt: string | null;
}

export interface VendorSalesDay {
  date: string;
  today: string;
  isToday: boolean;
  summary: SalesDaySummary;
  hourly: SalesHourBucket[];
  entries: SalesEntryDto[];
  pagination: PaginationMeta;
  session: SalesSessionContext | null;
}

export interface VendorTodaySalesSummary {
  revenue: number;
  revenueLabel: string;
  transactionCount: number;
  quantityTotal: number;
  recentEntries: SalesEntryDto[];
}

export const SALES_PAGE_SIZE = 10;
