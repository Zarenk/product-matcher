# product-matcher

[![CI](https://github.com/Zarenk/product-matcher/actions/workflows/ci.yml/badge.svg)](https://github.com/Zarenk/product-matcher/actions/workflows/ci.yml)

Zero-dependency-ish **TypeScript library for matching the same product across different e-commerce catalogs** — the "is this Lenovo IdeaPad on store A the same SKU as this one on store B?" problem (entity resolution / record linkage for retail).

It does **title normalization**, **spec canonicalization** (so `"Intel Core i7-13700H"`, `"i7 13700H"` and `"i7-13700h"` all collapse to one key), **identifier matching** (UPC/EAN/ASIN/MPN), **model-number matching**, **fuzzy title similarity** (`token_set_ratio`), **blocking** (narrowing a big catalog to a handful of candidates), and a **weighted composite score** with per-category tuning — then turns the score into a decision: `auto_match` / `review` / `new_product`.

> Extracted and packaged from the matching pipeline of a 12-store tech price-comparison platform (~8k listings, scrape → normalize → match). The original runs inside NestJS + TypeORM + PostgreSQL; this package is the framework-agnostic core, with the SQL-bound blocking step reimplemented in memory so you can drop it into anything.

---

## Why it's not just `fuzzball.token_set_ratio(a, b)`

Raw string similarity on product titles is noisy: stores reorder tokens, abbreviate (`R7` vs `Ryzen 7`), localize (`15.6 pulgadas` vs `15.6"`), and stuff titles with marketing words (`OFERTA`, `ENVÍO GRATIS`, `NUEVO`, color names). And the strongest signals — a matching **EAN** or **model number** — aren't fuzzy at all. This library layers those signals:

| Layer | What it contributes | Module |
|---|---|---|
| **Text normalization** | NFKD + strip diacritics, expand abbreviations, split compound tokens (`RTX3060` → `RTX 3060`), normalize units, drop stop words | `text-normalizer` |
| **Spec canonicalization** | CPU / GPU / resolution / OS strings → stable canonical keys (Intel, AMD, Apple, Snapdragon, Dimensity, Helio, NVIDIA, Radeon, Arc, …) | `spec-normalizer` |
| **Identifier match** | exact UPC / EAN / ASIN / MPN → instant, confident match | `identifier-matcher` |
| **Model-number match** | exact full model `1.0`, exact base model `0.85`, base-model-as-word inside model `0.80`; brand-gated | `model-number-matcher` |
| **Fuzzy title** | `token_set_ratio` over normalized titles (order-insensitive) | `fuzzy-matcher` |
| **Spec overlap** | weighted overlap over canonicalized specs; one-sided-missing fields get a *partial* penalty, not a full one | `fuzzy-matcher` |
| **Blocking** | brand+category → model-prefix → token-overlap fallback, capped at 50 candidates | `blocking` |
| **Composite scoring** | normalized weighted sum of the dimensions, weights per category (`laptops`, `components`, `peripherals`, `smartphones`, `monitores`, `desktops`) | `composite-matcher` |
| **Decision** | `auto_match` (`≥ 0.85`) / `review` (`≥ 0.6`) / `new_product` | `matchProduct()` |

The only runtime dependency is [`fuzzball`](https://www.npmjs.com/package/fuzzball) (FuzzyWuzzy port).

## Install

```bash
npm install product-matcher
# or: pnpm add product-matcher / yarn add product-matcher
```

> Published from this repo; if you're consuming it from source, `npm install && npm run build` produces `dist/`.

## Quick start

```ts
import { matchProduct, normalizeProductTitle, type MatchCandidate } from 'product-matcher';

// Your catalog (only `id` is required; the rest power the scorers).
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
];

// A new listing scraped from another store.
const outcome = matchProduct(
  {
    normalizedTitle: normalizeProductTitle(
      'Laptop Lenovo IdeaPad 3 15ITL6 Intel Core i5 8GB RAM 512GB SSD 15.6" FHD - OFERTA',
    ),
    brand: 'lenovo',
    categorySlug: 'laptops',
    modelBase: 'IdeaPad',
    modelFull: 'IdeaPad 3 15ITL6',
    specs: { /* ...ExtractedSpecs... */ } as any,
  },
  candidates,
);

// → { productId: 'lenovo-ideapad-3-15itl6', score: 0.93, decision: 'auto_match', breakdown: {...}, reason: 'composite' }
```

### Blocking first on large catalogs

`matchProduct` scores every candidate you give it, so on a big catalog run a cheap pre-filter first:

```ts
import { findCandidates, matchProduct } from 'product-matcher';

const shortlist = findCandidates(
  { brand: 'lenovo', categorySlug: 'laptops', normalizedTitle },
  fullCatalog,            // thousands of products
);                        // → up to 50 candidates

const outcome = matchProduct(listing, shortlist);
```

In the production system, levels 1–2 of `findCandidates` are pushed into SQL (`WHERE brand = ... AND category = ...`, `ILIKE` on `normalized_name`) and only the survivors are loaded — `findCandidates` mirrors that logic so you can test the strategy in memory or use it directly for small catalogs.

### Using the pieces directly

```ts
import {
  normalizeProductTitle, normalizeCpu, normalizeGpu, normalizeResolution,
  computeTitleSimilarity, computeSpecOverlap,
  matchByIdentifier, matchByModelNumber,
  computeCompositeScore, resolveWeights,
} from 'product-matcher';

normalizeCpu('Intel Core i7-13700H');                 // 'intel-i7-13700h'
normalizeGpu('NVIDIA GeForce RTX 4060');              // 'nvidia-rtx4060'
computeTitleSimilarity('ASUS VivoBook 15', 'VivoBook 15 ASUS');  // ~1
resolveWeights('peripherals');                         // { model: .30, brand: .15, specs: .15, title: .35, embed: 0, category: .05 }
```

## API surface

- `matchProduct(listing, candidates, thresholds?)` → `MatchOutcome` — the orchestrator.
- `findCandidates(input, products)` — in-memory blocking (3 levels, cap 50).
- `normalizeProductTitle(title)`, `ABBREVIATION_MAP`, `PRODUCT_STOP_WORDS`.
- `normalizeCpu`, `normalizeGpu`, `normalizeResolution`, `normalizeSpecForComparison`.
- `computeTitleSimilarity(a, b)`, `computeSpecOverlap(specsA, specsB)`.
- `matchByIdentifier(ids, products)`, `matchByModelNumber(modelBase, modelFull, brand, products)`.
- `computeCompositeScore(params)`, `resolveWeights(categorySlug)`, `DEFAULT_MATCH_WEIGHTS`.
- Types: `CanonicalProduct`, `ExtractedSpecs`, `ProductIdentifiers`, `ScoreBreakdown`, `MatchWeights`, `MatchListingInput`, `MatchCandidate`, `MatchOutcome`, `MatchThresholds`.

## Tuning

- **Weights** — copy `DEFAULT_MATCH_WEIGHTS`, tweak per category, pass your map into `computeCompositeScore` / `resolveWeights`. Components lean on `model` + `specs`; peripherals lean on `title`.
- **Thresholds** — `matchProduct(listing, candidates, { autoMatch: 0.9, review: 0.65 })`.
- **Stop words / abbreviations** — `PRODUCT_STOP_WORDS` and `ABBREVIATION_MAP` are exported; mutate them at startup for your locale/vertical.
- **Domain coverage** — `spec-normalizer` knows current Intel/AMD/Apple/Qualcomm/MediaTek/NVIDIA part-number shapes; add patterns as new families ship.

## Develop

```bash
npm install
npm run typecheck     # tsc --noEmit
npm test              # vitest run
npm run build         # emits dist/ (ESM-friendly CJS + .d.ts)
npm run ci            # all of the above
```

Tests live next to the code as `*.spec.ts` and cover the normalizers, the matchers, blocking, and the end-to-end `matchProduct` decision logic.

## Limitations / not in scope

- No vector embeddings yet — `ScoreBreakdown.embedScore` and the `embed` weight are reserved (`0`); wire your own embedding similarity in and bump the weight.
- No persistence, no scraping — this is the matching core. Bring your own extracted `ExtractedSpecs` and your own catalog.
- Spec canonicalization is tuned for **computers / phones / monitors**; other verticals will need their own normalizers.

## License

MIT — see [`LICENSE`](LICENSE).