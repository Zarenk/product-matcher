import { describe, it, expect } from 'vitest';
import { matchByModelNumber } from './model-number-matcher';
import type { CanonicalProduct } from './types';

function makeProduct(overrides: Record<string, unknown> = {}): CanonicalProduct {
  return {
    id: 'prod-1',
    brand: null,
    model: null,
    identifiers: {},
    ...overrides,
  } as unknown as CanonicalProduct;
}

describe('matchByModelNumber', () => {
  it('returns null when both modelBase and modelFull are null', () => {
    const products = [makeProduct({ model: 'IdeaPad 3' })];
    expect(matchByModelNumber(null, null, null, products)).toBeNull();
  });

  it('returns null when no products have a model', () => {
    const products = [makeProduct({ model: null })];
    expect(
      matchByModelNumber('IdeaPad', 'IdeaPad 3 15ITL6', 'lenovo', products),
    ).toBeNull();
  });

  it('exact full model match returns score 1.0', () => {
    const product = makeProduct({ model: 'IdeaPad 3 15ITL6' });
    const result = matchByModelNumber(
      'IdeaPad',
      'IdeaPad 3 15ITL6',
      'lenovo',
      [product],
    );
    expect(result).not.toBeNull();
    expect(result!.score).toBe(1.0);
    expect(result!.product).toBe(product);
  });

  it('full model match is case-insensitive', () => {
    const product = makeProduct({ model: 'ideapad 3 15itl6' });
    const result = matchByModelNumber(
      'IdeaPad',
      'IdeaPad 3 15ITL6',
      null,
      [product],
    );
    expect(result).not.toBeNull();
    expect(result!.score).toBe(1.0);
  });

  it('exact base model match returns score 0.85', () => {
    const product = makeProduct({ model: 'IdeaPad' });
    const result = matchByModelNumber('IdeaPad', null, null, [product]);
    expect(result).not.toBeNull();
    expect(result!.score).toBe(0.85);
  });

  it('product model containing base model (word boundary) returns 0.80', () => {
    const product = makeProduct({ model: 'IdeaPad 5 Pro' });
    const result = matchByModelNumber('IdeaPad', null, null, [product]);
    expect(result).not.toBeNull();
    expect(result!.score).toBe(0.80);
  });

  it('does NOT substring-match short base models across word boundaries', () => {
    // "15" should NOT match "IdeaPad 512" — would be a false positive with includes()
    const product = makeProduct({ model: 'IdeaPad 512' });
    const result = matchByModelNumber('15', null, null, [product]);
    expect(result).toBeNull();
  });

  it('skips product when brands do not match', () => {
    const product = makeProduct({ model: 'Pavilion x360', brand: 'hp' });
    const result = matchByModelNumber(
      'Pavilion',
      'Pavilion x360',
      'lenovo',
      [product],
    );
    expect(result).toBeNull();
  });

  it('matches when listing has brand but product does not', () => {
    const product = makeProduct({ model: 'IdeaPad 3', brand: null });
    const result = matchByModelNumber('IdeaPad', 'IdeaPad 3', 'lenovo', [
      product,
    ]);
    expect(result).not.toBeNull();
  });

  it('matches when product has brand but listing does not', () => {
    const product = makeProduct({ model: 'IdeaPad 3', brand: 'lenovo' });
    const result = matchByModelNumber('IdeaPad', 'IdeaPad 3', null, [product]);
    expect(result).not.toBeNull();
  });

  it('prefers exact full model over base model', () => {
    const baseOnly = makeProduct({
      id: 'p1',
      model: 'VivoBook',
      brand: 'asus',
    });
    const fullMatch = makeProduct({
      id: 'p2',
      model: 'VivoBook 15 X1502ZA',
      brand: 'asus',
    });

    const result = matchByModelNumber(
      'VivoBook',
      'VivoBook 15 X1502ZA',
      'asus',
      [baseOnly, fullMatch],
    );
    expect(result).not.toBeNull();
    expect(result!.score).toBe(1.0);
    expect(result!.product).toBe(fullMatch);
  });

  it('returns null when model does not match any product', () => {
    const products = [
      makeProduct({ model: 'Pavilion x360' }),
      makeProduct({ model: 'Envy 13' }),
    ];
    const result = matchByModelNumber('IdeaPad', 'IdeaPad 3', null, products);
    expect(result).toBeNull();
  });
});