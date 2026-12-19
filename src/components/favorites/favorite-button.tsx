'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { api, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/shared/types';

interface FavoriteButtonLabels {
  add: string;
  remove: string;
  addAria: string;
  removeAria: string;
}

interface FavoriteButtonProps {
  vendorSlug: string;
  initialFavorite: boolean;
  viewerRole: UserRole | null;
  loginNext: string;
  showLabel?: boolean;
  labels?: Partial<FavoriteButtonLabels>;
  variant?: ButtonProps['variant'];
  activeVariant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
  onToggled?: (favorite: boolean) => void;
  /** Server-rendered lists can refresh after a successful remove/add. */
  refreshOnChange?: boolean;
}

const DEFAULT_LABELS: FavoriteButtonLabels = {
  add: 'Favoritkan',
  remove: 'Tersimpan',
  addAria: 'Simpan ke favorit',
  removeAria: 'Hapus dari favorit',
};

export function FavoriteButton({
  vendorSlug,
  initialFavorite,
  viewerRole,
  loginNext,
  showLabel = true,
  labels,
  variant = 'outline',
  activeVariant,
  size = 'default',
  className,
  onToggled,
  refreshOnChange = false,
}: FavoriteButtonProps) {
  const router = useRouter();
  const [favorite, setFavorite] = useState(initialFavorite);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = { ...DEFAULT_LABELS, ...labels };

  // The same button instance is reused when the search modal switches vendor.
  useEffect(() => {
    setFavorite(initialFavorite);
    setError(null);
  }, [initialFavorite, vendorSlug]);

  if (viewerRole !== null && viewerRole !== 'customer') return null;

  async function toggle() {
    if (!viewerRole) {
      router.push(`/masuk?next=${encodeURIComponent(loginNext)}`);
      return;
    }

    const next = !favorite;
    setPending(true);
    setError(null);

    try {
      if (next) {
        await api.post('/api/favorites', { vendorSlug });
      } else {
        await api.delete(`/api/favorites/${encodeURIComponent(vendorSlug)}`);
      }

      setFavorite(next);
      onToggled?.(next);
      if (refreshOnChange) router.refresh();
    } catch (caught) {
      if (caught instanceof ApiClientError && caught.status === 401) {
        router.push(`/masuk?next=${encodeURIComponent(loginNext)}`);
        return;
      }
      setError(caught instanceof Error ? caught.message : 'Gagal memperbarui favorit.');
    } finally {
      setPending(false);
    }
  }

  const ariaLabel = favorite ? copy.removeAria : copy.addAria;

  return (
    <>
      <Button
        type="button"
        variant={favorite && activeVariant ? activeVariant : variant}
        size={size}
        className={cn(className)}
        onClick={() => void toggle()}
        disabled={pending}
        aria-pressed={favorite}
        aria-label={showLabel ? undefined : ariaLabel}
        title={error ?? ariaLabel}
      >
        <Heart className={cn(favorite && 'fill-current')} />
        {showLabel ? (
          <span>{viewerRole ? (favorite ? copy.remove : copy.add) : copy.add}</span>
        ) : null}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {error ?? ''}
      </span>
    </>
  );
}
