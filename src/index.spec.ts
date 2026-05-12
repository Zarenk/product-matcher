import { describe, it, expect } from 'vitest';
import { matchProduct, normalizeProductTitle, type MatchCandidate } from './index';

const candidates: MatchCandidate[] = [
  {
    id: 'lenovo-ideapad-3-15itl6',
    brand: 'lenovo',
    model: 'IdeaPad 3 15ITL6',
    identifiers: { ean: '0195477021234' },
    normalizedName: normalizeProductTitle('Lenovo IdeaPad 3 15ITL6 Core i5-1135G7 8GB 512GB SSD'),
    specs: {
      brand: 'lenovo', modelBase: 'IdeaPad', modelFull: 'IdeaPad 3 15ITL6',
      cpu: 'Intel Core i5-1135G7', gpu: null, ramGb: 8, storageGb: 512,
      storageType: 'SSD', screenSize: 15.6, resolution: 'FHD', os: 'Windows 11 Home',
      remainingTokens: [],
    },
  },
  {
    id: 'asus-vivobook-15-x1502za',
    brand: 'asus',
    model: 'VivoBook 15 X1502ZA',
    identifiers: {},
    normalizedName: normalizeProductTitle('ASUS VivoBook 15 X1502ZA Core i7-1255U 16GB 512GB SSD'),
  },
];

describe('matchProduct', () => {
  it('short-circuits on an exact identifier match', () => {
    const out = matchProduct(
      { normalizedTitle: 'whatever', identifiers: { ean: '0195477021234' } },
      candidates,
    );
    expect(out.decision).toBe('auto_match');
    expect(out.productId).toBe('lenovo-ideapad-3-15itl6');
    expect(out.reason).toBe('identifier');
  });

  it('auto-matches the same product listed by another store via model + title', () => {
    const out = matchProduct(
      {
        normalizedTitle: normalizeProductTitle(
          'Laptop Lenovo IdeaPad 3 15ITL6 Intel Core i5 8GB RAM 512GB SSD 15.6" FHD - Oferta',
        ),
        brand: 'lenovo',
        categorySlug: 'laptops',
        modelBase: 'IdeaPad',
        modelFull: 'IdeaPad 3 15ITL6',
        specs: {
          brand: 'lenovo', modelBase: 'IdeaPad', modelFull: 'IdeaPad 3 15ITL6',
          cpu: 'i5 1135G7', gpu: null, ramGb: 8, storageGb: 512,
          storageType: 'SSD', screenSize: 15.6, resolution: 'FHD', os: 'Windows 11',
          remainingTokens: [],
        },
      },
      candidates,
    );
    expect(out.productId).toBe('lenovo-ideapad-3-15itl6');
    expect(out.decision).toBe('auto_match');
    expect(out.breakdown).not.toBeNull();
  });

  it('returns new_product when there are no candidates', () => {
    const out = matchProduct({ normalizedTitle: 'something brand new' }, []);
    expect(out.decision).toBe('new_product');
    expect(out.productId).toBeNull();
    expect(out.reason).toBe('no-candidates');
  });

  it('returns new_product for an unrelated listing', () => {
    const out = matchProduct(
      { normalizedTitle: normalizeProductTitle('Mouse Logitech G502 Hero'), brand: 'logitech' },
      candidates,
    );
    expect(out.decision).toBe('new_product');
    expect(out.productId).toBeNull();
  });
});