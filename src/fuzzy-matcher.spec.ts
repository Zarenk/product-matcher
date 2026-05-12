import { describe, it, expect } from 'vitest';
import { computeTitleSimilarity, computeSpecOverlap } from './fuzzy-matcher';
import type { ExtractedSpecs } from './types';

function makeSpecs(overrides: Partial<ExtractedSpecs> = {}): ExtractedSpecs {
  return {
    brand: null,
    modelBase: null,
    modelFull: null,
    cpu: null,
    gpu: null,
    ramGb: null,
    storageGb: null,
    storageType: null,
    screenSize: null,
    resolution: null,
    os: null,
    remainingTokens: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// computeTitleSimilarity
// ---------------------------------------------------------------------------
describe('computeTitleSimilarity', () => {
  it('returns 1 for identical titles', () => {
    const score = computeTitleSimilarity(
      'Laptop ASUS VivoBook 15',
      'Laptop ASUS VivoBook 15',
    );
    expect(score).toBe(1);
  });

  it('returns 0 for empty first title', () => {
    expect(computeTitleSimilarity('', 'Laptop ASUS')).toBe(0);
  });

  it('returns 0 for empty second title', () => {
    expect(computeTitleSimilarity('Laptop ASUS', '')).toBe(0);
  });

  it('is case-insensitive', () => {
    const score = computeTitleSimilarity(
      'LAPTOP ASUS VIVOBOOK',
      'laptop asus vivobook',
    );
    expect(score).toBe(1);
  });

  it('handles reordered tokens well (token_set_ratio)', () => {
    const score = computeTitleSimilarity(
      'ASUS VivoBook Laptop 15.6"',
      'Laptop ASUS VivoBook 15.6 Pulgadas',
    );
    expect(score).toBeGreaterThan(0.7);
  });

  it('returns low score for completely different titles', () => {
    const score = computeTitleSimilarity(
      'Laptop ASUS VivoBook 15',
      'Mouse Logitech G502 Hero',
    );
    expect(score).toBeLessThan(0.4);
  });

  it('scores high for same product different stores', () => {
    const score = computeTitleSimilarity(
      'Laptop Lenovo IdeaPad 3 15ITL6 Intel Core i5 8GB 512GB SSD',
      'Lenovo IdeaPad 3 15ITL6 Core i5-1135G7 8GB 512GB 15.6"',
    );
    expect(score).toBeGreaterThan(0.6);
  });
});

// ---------------------------------------------------------------------------
// computeSpecOverlap
// ---------------------------------------------------------------------------
describe('computeSpecOverlap', () => {
  it('returns 0 when both specs have all null fields', () => {
    const score = computeSpecOverlap(makeSpecs(), makeSpecs());
    expect(score).toBe(0);
  });

  it('returns 1 when all comparable fields match', () => {
    const specs = makeSpecs({
      cpu: 'Intel Core i7-13700H',
      ramGb: 16,
      storageGb: 512,
      storageType: 'SSD',
      gpu: 'RTX 4060',
      screenSize: 15.6,
      resolution: 'FHD',
      os: 'Windows 11 Home',
    });
    const score = computeSpecOverlap(specs, specs);
    expect(score).toBe(1);
  });

  it('ignores fields where both sides are null', () => {
    const a = makeSpecs({ cpu: 'Intel Core i5-1335U', ramGb: 16 });
    const b = makeSpecs({ cpu: 'Intel Core i5-1335U', ramGb: 16 });
    // Both have null GPU, screenSize, etc — those are skipped, only cpu + ram count
    const score = computeSpecOverlap(a, b);
    expect(score).toBe(1);
  });

  it('penalizes mismatches on high-weight fields', () => {
    const a = makeSpecs({ cpu: 'Intel Core i7-13700H', ramGb: 16 });
    const b = makeSpecs({ cpu: 'Intel Core i5-1335U', ramGb: 16 });
    // CPU mismatch (weight=3), RAM match (weight=3)
    const score = computeSpecOverlap(a, b);
    expect(score).toBeCloseTo(0.5, 1);
  });

  it('normalizes CPU before comparing (canonical forms match)', () => {
    const a = makeSpecs({ cpu: 'Intel Core i7-13700H' });
    const b = makeSpecs({ cpu: 'i7 13700H' });
    // Both normalize to "intel-i7-13700h"
    const score = computeSpecOverlap(a, b);
    expect(score).toBe(1);
  });

  it('normalizes GPU before comparing', () => {
    const a = makeSpecs({ gpu: 'NVIDIA GeForce RTX 4060' });
    const b = makeSpecs({ gpu: 'RTX 4060' });
    const score = computeSpecOverlap(a, b);
    expect(score).toBe(1);
  });

  it('applies partial penalty when one side has null (not full weight)', () => {
    const a = makeSpecs({ cpu: 'Intel Core i5-1335U', gpu: 'RTX 4060' });
    const b = makeSpecs({ cpu: 'Intel Core i5-1335U', gpu: null });
    // cpu matches (weight 3), gpu: one-sided null -> 0.3 * 2 = 0.6 penalty weight
    // score = 3 / (3 + 0.6) = 0.833...
    const score = computeSpecOverlap(a, b);
    expect(score).toBeGreaterThan(0.8);
    expect(score).toBeLessThan(1);
  });

  it('does not penalize when both have same specs but some null fields', () => {
    // Two identical i7 laptops where RAM extraction failed on one side
    const a = makeSpecs({ cpu: 'Intel Core i7-13700H', ramGb: 16, storageGb: 512 });
    const b = makeSpecs({ cpu: 'Intel Core i7-13700H', ramGb: null, storageGb: 512 });
    // cpu match (3) + storage match (2.5) + ram partial penalty (3*0.3=0.9) = 5.5 / 6.4 = 0.859
    const score = computeSpecOverlap(a, b);
    expect(score).toBeGreaterThan(0.8);
  });

  it('numeric fields (ramGb, storageGb) compare as numbers', () => {
    const a = makeSpecs({ ramGb: 16, storageGb: 512 });
    const b = makeSpecs({ ramGb: 16, storageGb: 256 });
    // RAM matches, storage mismatches
    const score = computeSpecOverlap(a, b);
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThan(1);
  });
});