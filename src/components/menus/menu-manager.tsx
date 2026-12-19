'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiClientError } from '@/lib/api-client';
import type { MenuItemDto } from '@/shared/menu';

interface MenuManagerProps {
  initialItems: MenuItemDto[];
  vendorName: string;
}

interface MenuFormValues {
  name: string;
  description: string;
  price: string;
  isAvailableToday: boolean;
}

const EMPTY_FORM: MenuFormValues = {
  name: '',
  description: '',
  price: '',
  isAvailableToday: true,
};

function toFormValues(item: MenuItemDto): MenuFormValues {
  return {
    name: item.name,
    description: item.description ?? '',
    price: String(item.price),
    isAvailableToday: item.isAvailableToday,
  };
}

function parsePrice(value: string): number {
  const normalized = value.replace(/[^\d]/g, '');
  return normalized ? Number.parseInt(normalized, 10) : Number.NaN;
}

function formatPriceInput(value: string): string {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('id-ID').format(Number.parseInt(digits, 10));
}

function formErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Terjadi kesalahan. Coba lagi.';
}

function MenuFields({
  idPrefix,
  values,
  onChange,
  disabled,
}: {
  idPrefix: string;
  values: MenuFormValues;
  onChange: (next: MenuFormValues) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={`${idPrefix}-name`}>Nama menu</Label>
        <Input
          id={`${idPrefix}-name`}
          value={values.name}
          onChange={(e) => onChange({ ...values, name: e.target.value })}
          placeholder="Contoh: Siomay campur"
          maxLength={80}
          disabled={disabled}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-price`}>Harga</Label>
        <div className="relative">
          <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm">
            Rp
          </span>
          <Input
            id={`${idPrefix}-price`}
            inputMode="numeric"
            value={values.price}
            onChange={(e) => onChange({ ...values, price: formatPriceInput(e.target.value) })}
            placeholder="10.000"
            className="pl-11"
            disabled={disabled}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-availability`}>Ketersediaan hari ini</Label>
        <select
          id={`${idPrefix}-availability`}
          value={values.isAvailableToday ? 'available' : 'soldout'}
          onChange={(e) =>
            onChange({ ...values, isAvailableToday: e.target.value === 'available' })
          }
          disabled={disabled}
          className="border-input bg-background text-foreground focus-visible:ring-ring flex h-13 w-full rounded-xl border px-4 py-3 text-base shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="available">Tersedia</option>
          <option value="soldout">Habis hari ini</option>
        </select>
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={`${idPrefix}-description`}>Deskripsi (opsional)</Label>
        <textarea
          id={`${idPrefix}-description`}
          value={values.description}
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          placeholder="Contoh: Siomay, tahu, kentang, telur, bumbu kacang."
          maxLength={240}
          rows={3}
          disabled={disabled}
          className="border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring flex w-full rounded-xl border px-4 py-3 text-base shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
        <p className="text-muted-foreground text-xs">{values.description.length}/240</p>
      </div>
    </div>
  );
}

export function MenuManager({ initialItems, vendorName }: MenuManagerProps) {
  const [items, setItems] = useState(initialItems);
  const [showAdd, setShowAdd] = useState(initialItems.length === 0);
  const [addValues, setAddValues] = useState<MenuFormValues>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<MenuFormValues>(EMPTY_FORM);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const availableCount = useMemo(
    () => items.filter((item) => item.isAvailableToday).length,
    [items],
  );

  async function createItem() {
    const price = parsePrice(addValues.price);
    if (!addValues.name.trim()) return setError('Nama menu wajib diisi.');
    if (!Number.isFinite(price)) return setError('Harga menu wajib diisi.');

    setPendingKey('create');
    setError(null);
    setNotice(null);
    try {
      const result = await api.post<{ item: MenuItemDto }>('/api/vendor/menu', {
        name: addValues.name.trim(),
        description: addValues.description.trim() || undefined,
        price,
        isAvailableToday: addValues.isAvailableToday,
      });
      setItems((prev) => [...prev, result.item]);
      setAddValues(EMPTY_FORM);
      setShowAdd(false);
      setNotice('Menu berhasil ditambahkan.');
    } catch (caught) {
      setError(formErrorMessage(caught));
    } finally {
      setPendingKey(null);
    }
  }

  async function saveEdit(itemId: string) {
    const price = parsePrice(editValues.price);
    if (!editValues.name.trim()) return setError('Nama menu wajib diisi.');
    if (!Number.isFinite(price)) return setError('Harga menu wajib diisi.');

    setPendingKey(`edit:${itemId}`);
    setError(null);
    setNotice(null);
    try {
      const result = await api.patch<{ item: MenuItemDto }>(`/api/vendor/menu/${encodeURIComponent(itemId)}`, {
        name: editValues.name.trim(),
        description: editValues.description.trim() || '',
        price,
        isAvailableToday: editValues.isAvailableToday,
      });
      setItems((prev) => prev.map((item) => (item.id === itemId ? result.item : item)));
      setEditingId(null);
      setNotice('Menu berhasil diperbarui.');
    } catch (caught) {
      setError(formErrorMessage(caught));
    } finally {
      setPendingKey(null);
    }
  }

  async function toggleAvailability(item: MenuItemDto) {
    setPendingKey(`toggle:${item.id}`);
    setError(null);
    setNotice(null);
    try {
      const result = await api.patch<{ item: MenuItemDto }>(
        `/api/vendor/menu/${encodeURIComponent(item.id)}`,
        { isAvailableToday: !item.isAvailableToday },
      );
      setItems((prev) => prev.map((current) => (current.id === item.id ? result.item : current)));
    } catch (caught) {
      setError(formErrorMessage(caught));
    } finally {
      setPendingKey(null);
    }
  }

  async function removeItem(item: MenuItemDto) {
    const confirmed = window.confirm(`Hapus menu "${item.name}"? Tindakan ini tidak bisa dibatalkan.`);
    if (!confirmed) return;

    setPendingKey(`delete:${item.id}`);
    setError(null);
    setNotice(null);
    try {
      await api.delete(`/api/vendor/menu/${encodeURIComponent(item.id)}`);
      setItems((prev) => prev.filter((current) => current.id !== item.id));
      setNotice('Menu dihapus.');
    } catch (caught) {
      setError(formErrorMessage(caught));
    } finally {
      setPendingKey(null);
    }
  }

  async function move(itemId: string, direction: -1 | 1) {
    const index = items.findIndex((item) => item.id === itemId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= items.length) return;

    const nextItems = [...items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(nextIndex, 0, moved!);

    setPendingKey(`move:${itemId}`);
    setError(null);
    setNotice(null);
    const previous = items;
    setItems(nextItems);
    try {
      const result = await api.put<{ items: MenuItemDto[] }>('/api/vendor/menu/order', {
        itemIds: nextItems.map((item) => item.id),
      });
      setItems(result.items);
    } catch (caught) {
      setItems(previous);
      setError(formErrorMessage(caught));
    } finally {
      setPendingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
          <div>
            <CardTitle>Menu {vendorName}</CardTitle>
            <p className="text-muted-foreground mt-1 text-sm">
              {items.length} menu · {availableCount} tersedia hari ini
            </p>
          </div>
          <Button
            type="button"
            size="pill"
            onClick={() => {
              setShowAdd((value) => !value);
              setError(null);
              setNotice(null);
            }}
          >
            {showAdd ? <X aria-hidden /> : <Plus aria-hidden />}
            {showAdd ? 'Tutup form' : 'Tambah menu'}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Gagal menyimpan</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {notice && !error && (
            <Alert variant="success">
              <AlertTitle>Berhasil</AlertTitle>
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          )}

          {showAdd && (
            <div className="border-divider bg-muted/30 rounded-2xl border p-4 sm:p-5">
              <h2 className="text-foreground text-base font-semibold">Tambah menu baru</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Menu baru langsung tersimpan ke profil usahamu.
              </p>
              <div className="mt-4">
                <MenuFields
                  idPrefix="new-menu"
                  values={addValues}
                  onChange={setAddValues}
                  disabled={pendingKey === 'create'}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button type="button" onClick={() => void createItem()} disabled={pendingKey === 'create'}>
                  {pendingKey === 'create' ? 'Menyimpan...' : 'Simpan menu'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowAdd(false);
                    setAddValues(EMPTY_FORM);
                  }}
                  disabled={pendingKey === 'create'}
                >
                  Batal
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <Card className="border-dashed p-8 text-center sm:p-12">
          <h2 className="text-foreground text-lg font-bold">Belum ada menu</h2>
          <p className="text-muted-foreground mx-auto mt-2 max-w-md text-sm leading-relaxed">
            Tambahkan menu pertama agar pelanggan tahu apa yang kamu jual.
          </p>
          {!showAdd && (
            <Button type="button" size="pill" className="mt-5" onClick={() => setShowAdd(true)}>
              <Plus aria-hidden />
              Tambah menu pertama
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => {
            const isEditing = editingId === item.id;
            const isBusy = pendingKey !== null;
            return (
              <Card key={item.id}>
                <CardContent className="p-5 sm:p-6">
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-foreground font-semibold">Edit menu</h3>
                        <Badge variant={editValues.isAvailableToday ? 'success' : 'secondary'}>
                          {editValues.isAvailableToday ? 'Tersedia' : 'Habis hari ini'}
                        </Badge>
                      </div>
                      <MenuFields
                        idPrefix={`edit-${item.id}`}
                        values={editValues}
                        onChange={setEditValues}
                        disabled={pendingKey === `edit:${item.id}`}
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={() => void saveEdit(item.id)}
                          disabled={pendingKey === `edit:${item.id}`}
                        >
                          {pendingKey === `edit:${item.id}` ? 'Menyimpan...' : 'Simpan perubahan'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setEditingId(null)}
                          disabled={pendingKey === `edit:${item.id}`}
                        >
                          Batal
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-foreground text-lg font-semibold">{item.name}</h3>
                          <Badge variant={item.isAvailableToday ? 'success' : 'secondary'}>
                            {item.isAvailableToday ? 'Tersedia' : 'Habis hari ini'}
                          </Badge>
                        </div>
                        {item.description && (
                          <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                            {item.description}
                          </p>
                        )}
                        <p className="text-foreground mt-3 text-base font-semibold">{item.priceLabel}</p>
                      </div>

                      <div className="flex flex-wrap gap-2 sm:max-w-[280px] sm:justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void toggleAvailability(item)}
                          disabled={isBusy}
                        >
                          {pendingKey === `toggle:${item.id}`
                            ? 'Menyimpan...'
                            : item.isAvailableToday
                              ? 'Tandai habis'
                              : 'Tandai tersedia'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditValues(toFormValues(item));
                            setError(null);
                            setNotice(null);
                          }}
                          disabled={isBusy}
                        >
                          <Pencil aria-hidden />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => void move(item.id, -1)}
                          disabled={isBusy || index === 0}
                          aria-label={`Naikkan ${item.name}`}
                          title="Naikkan"
                        >
                          <ArrowUp aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => void move(item.id, 1)}
                          disabled={isBusy || index === items.length - 1}
                          aria-label={`Turunkan ${item.name}`}
                          title="Turunkan"
                        >
                          <ArrowDown aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => void removeItem(item)}
                          disabled={isBusy}
                          aria-label={`Hapus ${item.name}`}
                          title="Hapus"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-muted-foreground text-xs leading-relaxed">
        Status “Habis hari ini” akan kembali tersedia otomatis besok.
      </p>
    </div>
  );
}
