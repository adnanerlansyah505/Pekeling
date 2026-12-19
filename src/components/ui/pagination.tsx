'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  buildPageHref,
  getPaginationRange,
  type PaginationMeta,
} from '@/shared/pagination';

interface PaginationProps {
  pagination: PaginationMeta;
  basePath: string;
  searchParams?: Record<string, string | string[] | undefined>;
  pageParam?: string;
  itemLabel?: string;
  className?: string;
}

/**
 * Reusable page-number pagination with a jump-to-page control.
 *
 * Page links are real URLs, so the current page survives reloads, can be
 * shared, and works with browser back/forward. The jump form reuses the same
 * URL builder as the links.
 */
export function Pagination({
  pagination,
  basePath,
  searchParams,
  pageParam = 'page',
  itemLabel = 'item',
  className,
}: PaginationProps) {
  const router = useRouter();
  const pageInputId = useId();
  const [pageInput, setPageInput] = useState(String(pagination.page));

  useEffect(() => {
    setPageInput(String(pagination.page));
  }, [pagination.page]);

  if (pagination.totalItems === 0) return null;

  const firstItem = (pagination.page - 1) * pagination.pageSize + 1;
  const lastItem = Math.min(pagination.page * pagination.pageSize, pagination.totalItems);
  const pages = getPaginationRange(pagination.page, pagination.totalPages);
  const hrefFor = (page: number) =>
    buildPageHref(basePath, searchParams, page, pageParam);

  function jumpToPage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number.parseInt(pageInput, 10);
    const target = Number.isFinite(parsed)
      ? Math.min(Math.max(parsed, 1), pagination.totalPages)
      : pagination.page;
    router.push(hrefFor(target));
  }

  return (
    <div
      className={cn(
        'border-divider flex flex-col gap-4 border-t pt-5',
        pagination.totalPages > 1 && 'lg:flex-row lg:items-center lg:justify-between',
        className,
      )}
    >
      <p className="text-muted-foreground text-sm">
        Menampilkan {firstItem}–{lastItem} dari {pagination.totalItems} {itemLabel}
      </p>

      {pagination.totalPages > 1 ? (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between lg:justify-end">
          <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center gap-1.5">
            {pagination.hasPreviousPage ? (
              <Link
                href={hrefFor(pagination.page - 1)}
                aria-label="Halaman sebelumnya"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'size-9 rounded-lg px-0',
                )}
              >
                <ChevronLeft />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                aria-label="Halaman sebelumnya"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'pointer-events-none size-9 rounded-lg px-0 opacity-50',
                )}
              >
                <ChevronLeft />
              </span>
            )}

            {pages.map((item, index) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${index}`}
                  aria-hidden="true"
                  className="text-muted-foreground flex size-9 items-center justify-center text-sm"
                >
                  …
                </span>
              ) : item === pagination.page ? (
                <span
                  key={item}
                  aria-current="page"
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'sm' }),
                    'size-9 rounded-lg px-0',
                  )}
                >
                  {item}
                </span>
              ) : (
                <Link
                  key={item}
                  href={hrefFor(item)}
                  aria-label={`Halaman ${item}`}
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'size-9 rounded-lg px-0',
                  )}
                >
                  {item}
                </Link>
              ),
            )}

            {pagination.hasNextPage ? (
              <Link
                href={hrefFor(pagination.page + 1)}
                aria-label="Halaman berikutnya"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'size-9 rounded-lg px-0',
                )}
              >
                <ChevronRight />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                aria-label="Halaman berikutnya"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'pointer-events-none size-9 rounded-lg px-0 opacity-50',
                )}
              >
                <ChevronRight />
              </span>
            )}
          </nav>

          <form onSubmit={jumpToPage} className="flex items-center gap-2">
            <label
              htmlFor={pageInputId}
              className="text-muted-foreground text-sm whitespace-nowrap"
            >
              Lompat ke
            </label>
            <Input
              id={pageInputId}
              type="number"
              inputMode="numeric"
              min={1}
              max={pagination.totalPages}
              value={pageInput}
              onChange={(event) => setPageInput(event.target.value)}
              className="h-9 w-20 rounded-lg px-2 py-1 text-center text-sm"
              aria-label="Nomor halaman tujuan"
            />
            <Button type="submit" variant="outline" size="sm">
              Buka
            </Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
