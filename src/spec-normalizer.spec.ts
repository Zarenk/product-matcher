import { describe, it, expect } from 'vitest';
import {
  normalizeCpu,
  normalizeGpu,
  normalizeResolution,
  normalizeSpecForComparison,
} from './spec-normalizer';

// ---------------------------------------------------------------------------
// CPU normalization
// ---------------------------------------------------------------------------
describe('normalizeCpu', () => {
  it('returns null for null input', () => {
    expect(normalizeCpu(null)).toBeNull();
  });

  it('returns null for unparseable string', () => {
    expect(normalizeCpu('ARM Cortex-A78')).toBeNull();
  });

  // Intel Core iX
  it.each([
    ['Intel Core i7-13700H', 'intel-i7-13700h'],
    ['i7 13700H', 'intel-i7-13700h'],
    ['i7-13700h', 'intel-i7-13700h'],
    ['Core i5-1235U', 'intel-i5-1235u'],
    ['Intel Core i9-14900HX', 'intel-i9-14900hx'],
    ['Intel Core i3-1215U', 'intel-i3-1215u'],
  ])('Intel "%s" → "%s"', (input, expected) => {
    expect(normalizeCpu(input)).toBe(expected);
  });

  // Intel Ultra
  it.each([
    ['Intel Core Ultra 7 155H', 'intel-ultra7-155h'],
    ['Core Ultra 5 125H', 'intel-ultra5-125h'],
  ])('Intel Ultra "%s" → "%s"', (input, expected) => {
    expect(normalizeCpu(input)).toBe(expected);
  });

  // Intel N-series
  it('normalizes Intel N100', () => {
    expect(normalizeCpu('Intel N100')).toBe('intel-n100');
  });

  // AMD Ryzen
  it.each([
    ['AMD Ryzen 7 7730U', 'amd-ryzen7-7730u'],
    ['Ryzen 5 5600H', 'amd-ryzen5-5600h'],
    ['AMD Ryzen 9 7945HX', 'amd-ryzen9-7945hx'],
  ])('AMD Ryzen "%s" → "%s"', (input, expected) => {
    expect(normalizeCpu(input)).toBe(expected);
  });

  // AMD Athlon
  it('normalizes AMD Athlon Silver 3050U', () => {
    expect(normalizeCpu('AMD Athlon Silver 3050U')).toBe('amd-athlon-3050u');
  });

  // Apple M-series
  it.each([
    ['Apple M2', 'apple-m2'],
    ['M3 Pro', 'apple-m3-pro'],
    ['Apple M4 Max', 'apple-m4-max'],
    ['M1', 'apple-m1'],
  ])('Apple "%s" → "%s"', (input, expected) => {
    expect(normalizeCpu(input)).toBe(expected);
  });

  // Qualcomm Snapdragon
  it.each([
    ['Qualcomm Snapdragon 8 Gen 3', 'snapdragon-8gen3'],
    ['Snapdragon 778G', 'snapdragon-778g'],
    ['Snapdragon 695', 'snapdragon-695'],
  ])('Snapdragon "%s" → "%s"', (input, expected) => {
    expect(normalizeCpu(input)).toBe(expected);
  });

  // MediaTek Dimensity
  it.each([
    ['MediaTek Dimensity 9200', 'dimensity-9200'],
    ['Dimensity 7050', 'dimensity-7050'],
    ['MediaTek Dimensity 1080+', 'dimensity-1080+'],
  ])('Dimensity "%s" → "%s"', (input, expected) => {
    expect(normalizeCpu(input)).toBe(expected);
  });

  // MediaTek Helio
  it('normalizes MediaTek Helio G99', () => {
    expect(normalizeCpu('MediaTek Helio G99')).toBe('helio-g99');
  });

  // Equivalence: different surface forms → same canonical
  it('treats "Intel Core i7-13700H" and "i7 13700H" as equivalent', () => {
    expect(normalizeCpu('Intel Core i7-13700H')).toBe(
      normalizeCpu('i7 13700H'),
    );
  });
});

// ---------------------------------------------------------------------------
// GPU normalization
// ---------------------------------------------------------------------------
describe('normalizeGpu', () => {
  it('returns null for null input', () => {
    expect(normalizeGpu(null)).toBeNull();
  });

  it('returns null for unparseable string', () => {
    expect(normalizeGpu('Intel UHD Graphics')).toBeNull();
  });

  // NVIDIA
  it.each([
    ['NVIDIA GeForce RTX 4060', 'nvidia-rtx4060'],
    ['RTX 4060 Ti', 'nvidia-rtx4060ti'],
    ['GeForce GTX 1650', 'nvidia-gtx1650'],
    ['RTX 3050 Laptop GPU', 'nvidia-rtx3050'],
    ['MX 550', 'nvidia-mx550'],
    ['GT 730', 'nvidia-gt730'],
  ])('NVIDIA "%s" → "%s"', (input, expected) => {
    expect(normalizeGpu(input)).toBe(expected);
  });

  // AMD Radeon
  it.each([
    ['AMD Radeon RX 7600', 'amd-rx7600'],
    ['Radeon RX 6700 XT', 'amd-rx6700xt'],
    ['AMD Radeon 780M', 'amd-radeon780m'],
  ])('AMD "%s" → "%s"', (input, expected) => {
    expect(normalizeGpu(input)).toBe(expected);
  });

  // AMD Vega
  it('normalizes Radeon Vega 8', () => {
    expect(normalizeGpu('Radeon Vega 8')).toBe('amd-vega8');
  });

  // Intel Arc
  it.each([
    ['Intel Arc A770', 'intel-arc-a770'],
    ['Arc A380', 'intel-arc-a380'],
  ])('Intel Arc "%s" → "%s"', (input, expected) => {
    expect(normalizeGpu(input)).toBe(expected);
  });

  // Equivalence
  it('treats "NVIDIA GeForce RTX 4060" and "RTX 4060" as equivalent', () => {
    expect(normalizeGpu('NVIDIA GeForce RTX 4060')).toBe(
      normalizeGpu('RTX 4060'),
    );
  });
});

// ---------------------------------------------------------------------------
// Resolution normalization
// ---------------------------------------------------------------------------
describe('normalizeResolution', () => {
  it('returns null for null input', () => {
    expect(normalizeResolution(null)).toBeNull();
  });

  it('normalizes numeric resolution', () => {
    expect(normalizeResolution('1920x1080')).toBe('1920x1080');
  });

  it('normalizes resolution with spaces', () => {
    expect(normalizeResolution('1920 x 1080')).toBe('1920x1080');
  });

  it('extracts from "Full HD (1920x1080)"', () => {
    expect(normalizeResolution('Full HD (1920x1080)')).toBe('1920x1080');
  });

  it.each([
    ['FHD', '1920x1080'],
    ['Full HD', '1920x1080'],
    ['4K', '3840x2160'],
    ['4K UHD', '3840x2160'],
    ['QHD', '2560x1440'],
    ['HD', '1366x768'],
  ])('resolves alias "%s" → "%s"', (input, expected) => {
    expect(normalizeResolution(input)).toBe(expected);
  });

  it('returns null for unrecognized resolution', () => {
    expect(normalizeResolution('Super Ultra Wide')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// normalizeSpecForComparison
// ---------------------------------------------------------------------------
describe('normalizeSpecForComparison', () => {
  it('returns null for null value', () => {
    expect(normalizeSpecForComparison('cpu', null)).toBeNull();
  });

  it('converts number to string', () => {
    expect(normalizeSpecForComparison('ramGb', 16)).toBe('16');
  });

  it('delegates cpu to normalizeCpu', () => {
    expect(normalizeSpecForComparison('cpu', 'Intel Core i7-13700H')).toBe(
      'intel-i7-13700h',
    );
  });

  it('delegates gpu to normalizeGpu', () => {
    expect(normalizeSpecForComparison('gpu', 'RTX 4060')).toBe(
      'nvidia-rtx4060',
    );
  });

  it('delegates resolution to normalizeResolution', () => {
    expect(normalizeSpecForComparison('resolution', 'FHD')).toBe('1920x1080');
  });

  it('uppercases storageType', () => {
    expect(normalizeSpecForComparison('storageType', 'ssd')).toBe('SSD');
  });

  it('normalizes OS', () => {
    expect(normalizeSpecForComparison('os', 'Windows 11 Home')).toBe(
      'windows-11',
    );
  });

  it('falls back to lowercase trim for unknown fields', () => {
    expect(normalizeSpecForComparison('color', '  Red  ')).toBe('red');
  });
});