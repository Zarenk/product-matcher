import { describe, it, expect } from 'vitest';
import { findCandidates } from './blocking';
import type { CanonicalProduct } from './types';

function p(over: Partial<CanonicalProduct> & { id: string }): CanonicalProduct {
  return { isActive: true, ...over };
}

const catalog: CanonicalProduct[] = [
  p({ id: 'l1', brand: 'lenovo', categorySlug: 'laptops', normalizedName: 'lenovo ideapad 3 15itl6 core i5' }),
  p({ id: 'l2', brand: 'lenovo', categorySlug: 'laptops', normalizedName: 'lenovo ideapad 5 pro 16ach6' }),
  p({ id: 'a1', brand: 'asus', categorySlug: 'laptops', normalizedName: 'asus vivobook 15 x1502za core i7' }),
  p({ id: 'h1', brand: 'hp', categorySlug: 'laptops', normalizedName: 'hp pavilion 15 ryzen 5' }),
  p({ id: 'm1', brand: 'logitech', categorySlug: 'peripherals', normalizedName: 'logitech g502 hero mouse' }),
  p({ id: 'x1', brand: 'lenovo', categorySlug: 'laptops', normalizedName: 'lenovo legion 5', isActive: false }),
];

describe('findCandidates', () => {
  it('Level 1: returns brand + category matches first', () => {
    const result = findCandidates(
      { brand: 'lenovo', categorySlug: 'laptops', normalizedTitle: 'ideapad legion thinkpad' },
      catalog,
    );
    const ids = result.map((c) => c.id);
    // Both lenovo laptops are picked up by level 1.
    expect(ids).toContain('l1');
    expect(ids).toContain('l2');
    // A peripheral with no token overlap is never reached.
    expect(ids).not.toContain('m1');
  });

  it('does NOT mix in other brands when level 1 already has enough', () => {
    const manyLenovo: CanonicalProduct[] = [
      ...catalog,
      ...Array.from({ length: 8 }, (_, i) =>
        p({ id: `lx${i}`, brand: 'lenovo', categorySlug: 'laptops', normalizedName: `lenovo thinkbook ${i}` }),
      ),
    ];
    const result = findCandidates(
      { brand: 'lenovo', categorySlug: 'laptops', normalizedTitle: 'ideapad core i5' },
      manyLenovo,
    );
    const ids = result.map((c) => c.id);
    // >= 5 lenovo laptops from level 1 → the token-overlap fallback never runs.
    expect(ids.every((id) => id.startsWith('l'))).toBe(true);
    expect(ids).not.toContain('a1');
  });

  it('excludes inactive products', () => {
    const result = findCandidates(
      { brand: 'lenovo', categorySlug: 'laptops', normalizedTitle: 'legion 5' },
      catalog,
    );
    expect(result.map((c) => c.id)).not.toContain('x1');
  });

  it('caps the result set at 50', () => {
    const big: CanonicalProduct[] = Array.from({ length: 120 }, (_, i) =>
      p({ id: `b${i}`, brand: 'acme', categorySlug: 'laptops', normalizedName: `acme model ${i}` }),
    );
    const result = findCandidates(
      { brand: 'acme', categorySlug: 'laptops', normalizedTitle: 'acme model' },
      big,
    );
    expect(result.length).toBe(50);
  });

  it('fallback: token overlap on normalized name when brand/category miss', () => {
    const result = findCandidates(
      { brand: null, categorySlug: null, normalizedTitle: 'vivobook x1502za' },
      catalog,
    );
    expect(result.map((c) => c.id)).toContain('a1');
  });

  it('returns an empty array when nothing matches', () => {
    const result = findCandidates(
      { brand: 'samsung', categorySlug: 'monitores', normalizedTitle: 'odyssey g7' },
      catalog,
    );
    expect(result).toEqual([]);
  });

  it('de-duplicates across levels', () => {
    const result = findCandidates(
      { brand: 'lenovo', categorySlug: 'laptops', normalizedTitle: 'lenovo ideapad 3' },
      catalog,
    );
    const ids = result.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});