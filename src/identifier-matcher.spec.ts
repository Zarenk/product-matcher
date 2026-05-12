import { describe, it, expect } from 'vitest';
import { matchByIdentifier } from './identifier-matcher';
import type { CanonicalProduct } from './types';

// Minimal canonical-product stub for the matcher.
function makeProduct(overrides: Record<string, unknown> = {}): CanonicalProduct {
  return {
    id: 'prod-1',
    brand: null,
    model: null,
    identifiers: {},
    ...overrides,
  } as unknown as CanonicalProduct;
}

describe('matchByIdentifier', () => {
  it('returns null when identifiers is empty', () => {
    const products = [makeProduct({ identifiers: { ean: '1234567890123' } })];
    expect(matchByIdentifier({}, products)).toBeNull();
  });

  it('returns null when no products have identifiers', () => {
    const products = [makeProduct({ identifiers: null })];
    expect(matchByIdentifier({ ean: '1234567890123' }, products)).toBeNull();
  });

  it('matches by EAN (exact)', () => {
    const product = makeProduct({ identifiers: { ean: '1234567890123' } });
    const result = matchByIdentifier({ ean: '1234567890123' }, [product]);
    expect(result).toBe(product);
  });

  it('matches by UPC', () => {
    const product = makeProduct({ identifiers: { upc: '012345678901' } });
    const result = matchByIdentifier({ upc: '012345678901' }, [product]);
    expect(result).toBe(product);
  });

  it('matches by MPN', () => {
    const product = makeProduct({ identifiers: { mpn: 'X1502ZA-EJ789W' } });
    const result = matchByIdentifier({ mpn: 'X1502ZA-EJ789W' }, [product]);
    expect(result).toBe(product);
  });

  it('is case-insensitive', () => {
    const product = makeProduct({ identifiers: { ean: 'ABC123' } });
    const result = matchByIdentifier({ ean: 'abc123' }, [product]);
    expect(result).toBe(product);
  });

  it('trims whitespace before comparing', () => {
    const product = makeProduct({ identifiers: { ean: '  1234567890123  ' } });
    const result = matchByIdentifier({ ean: '1234567890123' }, [product]);
    expect(result).toBe(product);
  });

  it('returns first matching product', () => {
    const p1 = makeProduct({ id: 'p1', identifiers: { ean: '111' } });
    const p2 = makeProduct({ id: 'p2', identifiers: { ean: '222' } });
    const result = matchByIdentifier({ ean: '222' }, [p1, p2]);
    expect(result).toBe(p2);
  });

  it('returns null when no identifier matches', () => {
    const product = makeProduct({ identifiers: { ean: '111' } });
    const result = matchByIdentifier({ ean: '999' }, [product]);
    expect(result).toBeNull();
  });

  it('skips products with non-object identifiers', () => {
    const product = makeProduct({ identifiers: 'not-an-object' });
    const result = matchByIdentifier({ ean: '123' }, [product]);
    expect(result).toBeNull();
  });

  it('matches across different identifier keys', () => {
    const product = makeProduct({ identifiers: { mpn: 'MODEL-A' } });
    // Listing has EAN but not MPN — no match
    expect(matchByIdentifier({ ean: 'MODEL-A' }, [product])).toBeNull();
    // Listing has MPN — match
    expect(matchByIdentifier({ mpn: 'MODEL-A' }, [product])).toBe(product);
  });
});