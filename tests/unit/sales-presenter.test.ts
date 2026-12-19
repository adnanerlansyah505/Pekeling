import { describe, expect, it } from 'vitest';
import { buildSalesCsv, pickBusiestHour, toHourlyBuckets, toSalesDaySummary } from '@/server/modules/sales/presenter';

describe('sales presenter', () => {
  it('builds a full 24-hour bucket list', () => {
    const buckets = toHourlyBuckets([{ hour: 9, revenue: '10000.00', count: 2, quantity: 3 }]);
    expect(buckets).toHaveLength(24);
    expect(buckets[9]).toMatchObject({ hour: 9, revenue: 10000, transactionCount: 2, quantity: 3 });
    expect(buckets[0]).toMatchObject({ hour: 0, revenue: 0, transactionCount: 0, quantity: 0 });
  });

  it('picks the busiest hour by revenue then transaction count', () => {
    const busiest = pickBusiestHour([
      { hour: 9, revenue: 20000, transactionCount: 3, quantity: 3 },
      { hour: 10, revenue: 20000, transactionCount: 4, quantity: 1 },
      { hour: 11, revenue: 1000, transactionCount: 1, quantity: 1 },
    ]);

    expect(busiest?.hour).toBe(10);
  });

  it('summarizes revenue and average', () => {
    const summary = toSalesDaySummary(
      { total: '84000.00', count: 6, quantity: 18 },
      [{ hour: 15, revenue: '30000.00', count: 2, quantity: 5 }],
    );

    expect(summary.revenue).toBe(84000);
    expect(summary.transactionCount).toBe(6);
    expect(summary.quantityTotal).toBe(18);
    expect(summary.average).toBe(14000);
    expect(summary.busiestHour).toBe(15);
  });

  it('escapes CSV fields', () => {
    const csv = buildSalesCsv([
      {
        id: '1',
        vendorId: 'v',
        sessionId: null,
        amount: '10000.00',
        quantity: 1,
        note: 'Siomay, "pedas"',
        recordedAt: new Date('2026-12-12T02:10:00.000Z'),
        clientUuid: '11111111-1111-4111-8111-111111111111',
        createdAt: new Date('2026-12-12T02:10:00.000Z'),
      },
    ]);

    expect(csv).toContain('Waktu,Nominal (Rp),Porsi,Catatan');
    expect(csv).toContain('"Siomay, ""pedas"""');
  });
});
