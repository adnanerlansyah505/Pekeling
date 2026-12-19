import { z } from 'zod';
import { withRoute, parseJson, parseQuery } from '@/server/http/handler';
import { createSalesEntrySchema } from '@/shared/schemas/sales';
import { SALES_PAGE_SIZE } from '@/shared/sales';
import { getVendorSalesDay, recordVendorSale } from '@/server/modules/sales/service';

export const runtime = 'nodejs';

const querySchema = z.object({
  date: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export const GET = withRoute({ auth: 'vendor' }, async ({ req, user }) => {
  const query = parseQuery(req, querySchema);
  const page = Number.parseInt(query.page ?? '', 10);
  const rawPageSize = Number.parseInt(query.pageSize ?? '', 10);

  const result = await getVendorSalesDay(user!.id, {
    date: query.date,
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(rawPageSize) && rawPageSize > 0 ? rawPageSize : SALES_PAGE_SIZE,
  });

  return {
    date: result.date,
    today: result.today,
    isToday: result.isToday,
    summary: result.summary,
    hourly: result.hourly,
    entries: result.entries,
    pagination: result.pagination,
    session: result.session,
    fetchedAt: new Date().toISOString(),
  };
});

export const POST = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 120, windowMs: 60_000, scope: 'vendor-sales:create' },
  },
  async ({ req, user }) => {
    const body = await parseJson(req, createSalesEntrySchema);
    const sale = await recordVendorSale(user!.id, body);
    return { sale };
  },
);
