import { describe, expect, it } from 'vitest';
import {
  buildPageHref,
  getPaginationRange,
  normalizePage,
  paginationMeta,
  parsePageParam,
} from '@/shared/pagination';

describe('parsePageParam', () => {
  it('defaults invalid values to 1', () => {
    expect(parsePageParam(undefined)).toBe(1);
    expect(parsePageParam('')).toBe(1);
    expect(parsePageParam('0')).toBe(1);
    expect(parsePageParam('-2')).toBe(1);
    expect(parsePageParam('abc')).toBe(1);
  });

  it('parses positive integers', () => {
    expect(parsePageParam('2')).toBe(2);
    expect(parsePageParam(['3', '4'])).toBe(3);
  });
});

describe('paginationMeta', () => {
  it('computes totals and range flags', () => {
    expect(paginationMeta(13, 2, 6)).toEqual({
      page: 2,
      pageSize: 6,
      totalItems: 13,
      totalPages: 3,
      hasPreviousPage: true,
      hasNextPage: true,
    });
  });

  it('clamps pages beyond the last page', () => {
    expect(paginationMeta(13, 99, 6).page).toBe(3);
  });

  it('returns an empty single-page state when there are no items', () => {
    expect(paginationMeta(0, 2, 6)).toEqual({
      page: 1,
      pageSize: 6,
      totalItems: 0,
      totalPages: 0,
      hasPreviousPage: false,
      hasNextPage: false,
    });
  });
});

describe('normalizePage', () => {
  it('keeps pages inside bounds', () => {
    expect(normalizePage(0, 5)).toBe(1);
    expect(normalizePage(7, 5)).toBe(5);
    expect(normalizePage(3, 5)).toBe(3);
  });
});

describe('getPaginationRange', () => {
  it('returns all pages when the range is small', () => {
    expect(getPaginationRange(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('adds ellipses for large ranges', () => {
    expect(getPaginationRange(1, 10)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 10]);
    expect(getPaginationRange(6, 10)).toEqual([1, 'ellipsis', 5, 6, 7, 'ellipsis', 10]);
    expect(getPaginationRange(10, 10)).toEqual([1, 'ellipsis', 6, 7, 8, 9, 10]);
  });
});

describe('buildPageHref', () => {
  it('preserves other query params and omits page 1', () => {
    expect(buildPageHref('/favorit', { q: 'bakso', page: '2' }, 1)).toBe('/favorit?q=bakso');
    expect(buildPageHref('/favorit', { q: 'bakso' }, 3)).toBe('/favorit?q=bakso&page=3');
  });

  it('keeps repeated params', () => {
    expect(buildPageHref('/favorit', { tag: ['a', 'b'] }, 2)).toBe('/favorit?tag=a&tag=b&page=2');
  });
});
