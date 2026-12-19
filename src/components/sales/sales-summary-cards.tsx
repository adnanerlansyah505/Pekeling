import { Card, CardContent } from '@/components/ui/card';
import type { SalesDaySummary } from '@/shared/sales';

interface SalesSummaryCardsProps {
  summary: SalesDaySummary;
}

export function SalesSummaryCards({ summary }: SalesSummaryCardsProps) {
  const cards = [
    {
      label: 'Pendapatan',
      value: summary.revenueLabel,
      note: 'Total nominal tercatat',
    },
    {
      label: 'Transaksi tercatat',
      value: String(summary.transactionCount),
      note: summary.transactionCount === 1 ? '1 catatan penjualan' : `${summary.transactionCount} catatan penjualan`,
    },
    {
      label: 'Porsi terjual',
      value: String(summary.quantityTotal),
      note: 'Jumlah porsi dari catatan',
    },
    {
      label: 'Rata-rata transaksi',
      value: summary.averageLabel,
      note: 'Pendapatan dibagi transaksi',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardContent className="p-5">
            <p className="text-muted-foreground text-sm font-medium">{card.label}</p>
            <p className="text-foreground mt-3 text-3xl font-bold tracking-tight">{card.value}</p>
            <p className="text-muted-foreground mt-2 text-xs">{card.note}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
