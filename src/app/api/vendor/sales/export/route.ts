import { z } from 'zod';
import { withRoute, parseQuery } from '@/server/http/handler';
import { exportVendorSalesCsv } from '@/server/modules/sales/service';

export const runtime = 'nodejs';

const querySchema = z.object({
  date: z.string().optional(),
});

export const GET = withRoute(
  {
    auth: 'vendor',
    rateLimit: { limit: 30, windowMs: 60_000, scope: 'vendor-sales:export' },
  },
  async ({ req, user }) => {
    const query = parseQuery(req, querySchema);
    const result = await exportVendorSalesCsv(user!.id, { date: query.date });

    return new Response(result.csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${result.filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  },
);
