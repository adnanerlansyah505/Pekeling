'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { shiftWibDate } from '@/shared/format';

interface SalesDateNavProps {
  date: string;
  today: string;
}

export function SalesDateNav({ date, today }: SalesDateNavProps) {
  const router = useRouter();
  const isToday = date === today;
  const previous = shiftWibDate(date, -1);
  const next = shiftWibDate(date, 1);
  const canGoNext = next <= today;

  function go(nextDate: string) {
    const params = new URLSearchParams();
    if (nextDate !== today) params.set('date', nextDate);
    const query = params.toString();
    router.push(query ? `/beranda/catatan?${query}` : '/beranda/catatan');
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Hari sebelumnya"
        onClick={() => go(previous)}
      >
        <ChevronLeft />
      </Button>

      <label className="sr-only" htmlFor="sales-date">
        Pilih tanggal
      </label>
      <input
        id="sales-date"
        type="date"
        value={date}
        max={today}
        onChange={(event) => {
          const value = event.target.value;
          if (value) go(value);
        }}
        className="border-input bg-background text-foreground focus-visible:ring-ring h-10 rounded-lg border px-3 text-sm shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      />

      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Hari berikutnya"
        onClick={() => go(next)}
        disabled={!canGoNext}
      >
        <ChevronRight />
      </Button>

      {!isToday && (
        <Button type="button" variant="ghost" size="sm" onClick={() => go(today)}>
          Hari ini
        </Button>
      )}
    </div>
  );
}
