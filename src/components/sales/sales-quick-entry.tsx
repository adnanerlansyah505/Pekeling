'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Minus, Plus } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiClientError } from '@/lib/api-client';

interface SalesQuickEntryProps {
  isToday: boolean;
  todayLabel: string;
}

function createClientUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand % 4) + 8;
    return value.toString(16);
  });
}

function formatPriceInput(value: string): string {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('id-ID').format(Number.parseInt(digits, 10));
}

function parsePrice(value: string): number {
  const normalized = value.replace(/[^\d]/g, '');
  return normalized ? Number.parseInt(normalized, 10) : Number.NaN;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Terjadi kesalahan. Coba lagi.';
}

export function SalesQuickEntry({ isToday, todayLabel }: SalesQuickEntryProps) {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [clientUuid, setClientUuid] = useState(createClientUuid);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit() {
    const parsedAmount = parsePrice(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Nominal penjualan wajib diisi.');
      return;
    }

    setPending(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/api/vendor/sales', {
        amount: parsedAmount,
        quantity,
        note: note.trim() || undefined,
        clientUuid,
      });
      setAmount('');
      setQuantity(1);
      setNote('');
      setClientUuid(createClientUuid());
      setNotice('Penjualan berhasil dicatat.');
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card id="catat-penjualan">
      <CardHeader className="space-y-1">
        <CardTitle>Catat penjualan</CardTitle>
        <p className="text-muted-foreground text-sm">
          {isToday
            ? `Catat penjualan untuk hari ini, ${todayLabel}.`
            : 'Pencatatan baru hanya tersedia untuk hari ini.'}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isToday && (
          <Alert variant="warning">
            <AlertTitle>Mode lihat saja</AlertTitle>
            <AlertDescription>
              Kamu sedang melihat catatan tanggal lain. Kembali ke hari ini untuk menambah catatan.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Gagal menyimpan</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {notice && !error && (
          <Alert variant="success">
            <AlertTitle>Tersimpan</AlertTitle>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <Label htmlFor="sales-amount">Nominal</Label>
          <div className="relative">
            <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm">
              Rp
            </span>
            <Input
              id="sales-amount"
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(formatPriceInput(event.target.value))}
              placeholder="10.000"
              className="pl-11"
              disabled={pending || !isToday}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sales-quantity">Porsi</Label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Kurangi porsi"
              onClick={() => setQuantity((value) => Math.max(0, value - 1))}
              disabled={pending || !isToday || quantity <= 0}
            >
              <Minus />
            </Button>
            <Input
              id="sales-quantity"
              inputMode="numeric"
              value={String(quantity)}
              onChange={(event) => {
                const digits = event.target.value.replace(/[^\d]/g, '');
                setQuantity(digits ? Math.min(10000, Number.parseInt(digits, 10)) : 0);
              }}
              className="text-center"
              disabled={pending || !isToday}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Tambah porsi"
              onClick={() => setQuantity((value) => Math.min(10000, value + 1))}
              disabled={pending || !isToday}
            >
              <Plus />
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">Isi 0 jika hanya ingin mencatat nominal.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sales-note">Catatan (opsional)</Label>
          <textarea
            id="sales-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Contoh: Siomay 2 porsi, es teh 1"
            maxLength={240}
            rows={3}
            disabled={pending || !isToday}
            className="border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring flex w-full rounded-xl border px-4 py-3 text-base shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
          <p className="text-muted-foreground text-xs">{note.length}/240</p>
        </div>

        <Button type="button" className="w-full" onClick={() => void submit()} disabled={pending || !isToday}>
          {pending ? 'Menyimpan...' : 'Simpan catatan'}
        </Button>
      </CardContent>
    </Card>
  );
}
