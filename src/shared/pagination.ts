/**
 * Small, framework-free pagination helpers.
 *
 * Pages are 1-based and always deep-linkable through a query parameter. The
 * helpers are shared by the BFF and the reusable pagination UI so both sides
 * agree on how invalid or out-of-range page numbers behave.
 */

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export type PaginationRangeItem = number | 'ellipsis';

type QueryValue = string | string[] | undefined;

/** Parse a raw `?page=` value. Anything invalid becomes the fallback (1). */
export function parsePageParam(value: QueryValue, fallback = 1): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return fallback;

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return parsed;
}

/** Clamp a page to the currently available range. Empty lists land on page 1. */
export function normalizePage(page: number, totalPages: number): number {
  if (totalPages <= 0) return 1;
  return Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
}

/**
 * Build the pagination metadata used by the server list service and the UI.
 *
 * `page` is normalised to the last available page when the caller asks for a
 * page beyond the end. That makes out-of-range deep links render meaningful
 * content while the page can still canonicalise the URL.
 */
export function paginationMeta(totalItems: number, page: number, pageSize: number): PaginationMeta {
  const safePageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Math.trunc(pageSize) || DEFAULT_PAGE_SIZE),
  );
  const safeTotal = Math.max(0, Math.trunc(totalItems) || 0);
  const totalPages = Math.ceil(safeTotal / safePageSize);
  const safePage = normalizePage(page, totalPages);

  return {
    page: safePage,
    pageSize: safePageSize,
    totalItems: safeTotal,
    totalPages,
    hasPreviousPage: safePage > 1,
    hasNextPage: safePage < totalPages,
  };
}

/**
 * Compact page numbers for the pagination control:
 * `1 … 4 5 6 … 12`. `siblingCount` controls how many pages surround the
 * current page.
 */
export function getPaginationRange(
  currentPage: number,
  totalPages: number,
  siblingCount = 1,
): PaginationRangeItem[] {
  if (totalPages <= 0) return [];
  if (totalPages === 1) return [1];

  const current = normalizePage(currentPage, totalPages);
  const siblings = Math.max(0, Math.trunc(siblingCount));
  // first + last + current + siblings on both sides + two ellipses
  const maxWithoutEllipsis = siblings * 2 + 5;
  if (totalPages <= maxWithoutEllipsis) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const leftSibling = Math.max(current - siblings, 1);
  const rightSibling = Math.min(current + siblings, totalPages);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < totalPages - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftItemCount = siblings * 2 + 3;
    return [
      ...Array.from({ length: leftItemCount }, (_, index) => index + 1),
      'ellipsis',
      totalPages,
    ];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightItemCount = siblings * 2 + 3;
    return [
      1,
      'ellipsis',
      ...Array.from(
        { length: rightItemCount },
        (_, index) => totalPages - rightItemCount + index + 1,
      ),
    ];
  }

  return [
    1,
    'ellipsis',
    ...Array.from(
      { length: rightSibling - leftSibling + 1 },
      (_, index) => leftSibling + index,
    ),
    'ellipsis',
    totalPages,
  ];
}

/**
 * Build a same-page href that preserves every other query parameter. Page 1
 * omits the parameter so the canonical URL stays clean.
 */
export function buildPageHref(
  basePath: string,
  searchParams: Record<string, QueryValue> | undefined,
  page: number,
  pageParam = 'page',
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (key === pageParam || value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, item);
    } else {
      params.set(key, value);
    }
  }

  if (page > 1) params.set(pageParam, String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
