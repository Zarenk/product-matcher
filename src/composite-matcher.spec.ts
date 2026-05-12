import { describe, it, expect } from 'vitest';
import { computeCompositeScore, resolveWeights } from './composite-matcher';

describe('computeCompositeScore', () => {
  it('returns 0 when all scores are 0', () => {
    const { score } = computeCompositeScore({
      modelScore: 0,
      brandScore: 0,
      specScore: 0,
      titleScore: 0,
      embedScore: 0,
      categoryScore: 0,
      weights: resolveWeights('laptops'),
    });
    expect(score).toBe(0);
  });

  it('returns 1 when all scores are 1', () => {
    const { score } = computeCompositeScore({
      modelScore: 1,
      brandScore: 1,
      specScore: 1,
      titleScore: 1,
      embedScore: 1,
      categoryScore: 1,
      weights: resolveWeights('laptops'),
    });
    expect(score).toBeCloseTo(1, 5);
  });

  it('produces score in 0-1 range', () => {
    const { score } = computeCompositeScore({
      modelScore: 0.9,
      brandScore: 1.0,
      specScore: 0.7,
      titleScore: 0.8,
      embedScore: 0,
      categoryScore: 1.0,
      weights: resolveWeights('laptops'),
    });
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it('weights model score higher than category for laptops', () => {
    const modelOnly = computeCompositeScore({
      modelScore: 1,
      brandScore: 0,
      specScore: 0,
      titleScore: 0,
      embedScore: 0,
      categoryScore: 0,
      weights: resolveWeights('laptops'),
    });

    const categoryOnly = computeCompositeScore({
      modelScore: 0,
      brandScore: 0,
      specScore: 0,
      titleScore: 0,
      embedScore: 0,
      categoryScore: 1,
      weights: resolveWeights('laptops'),
    });

    expect(modelOnly.score).toBeGreaterThan(categoryOnly.score);
  });

  it('returns breakdown with all dimension scores', () => {
    const { breakdown } = computeCompositeScore({
      modelScore: 0.9,
      brandScore: 0.8,
      specScore: 0.7,
      titleScore: 0.6,
      embedScore: 0.5,
      categoryScore: 0.4,
      weights: resolveWeights('laptops'),
    });

    expect(breakdown.modelScore).toBe(0.9);
    expect(breakdown.brandScore).toBe(0.8);
    expect(breakdown.specScore).toBe(0.7);
    expect(breakdown.titleScore).toBe(0.6);
    expect(breakdown.embedScore).toBe(0.5);
    expect(breakdown.categoryScore).toBe(0.4);
    expect(breakdown.weights).toBeDefined();
  });

  it('handles zero total weight gracefully', () => {
    const { score } = computeCompositeScore({
      modelScore: 1,
      brandScore: 1,
      specScore: 1,
      titleScore: 1,
      embedScore: 1,
      categoryScore: 1,
      weights: {},
    });
    expect(score).toBe(0);
  });

  it('uses custom weights correctly', () => {
    // Only model weight = 1, everything else = 0
    const { score } = computeCompositeScore({
      modelScore: 0.8,
      brandScore: 0.2,
      specScore: 0.3,
      titleScore: 0.4,
      embedScore: 0.5,
      categoryScore: 0.6,
      weights: { model: 1, brand: 0, specs: 0, title: 0, embed: 0, category: 0 },
    });
    expect(score).toBeCloseTo(0.8, 5);
  });
});

describe('resolveWeights', () => {
  it('returns laptops weights for null category', () => {
    const weights = resolveWeights(null);
    expect(weights.model).toBe(0.35);
    expect(weights.brand).toBe(0.15);
  });

  it('returns laptops weights by default', () => {
    const weights = resolveWeights('laptops');
    expect(weights.model).toBe(0.35);
    expect(weights.specs).toBe(0.25);
  });

  it('returns smartphones weights', () => {
    const weights = resolveWeights('smartphones');
    expect(weights.model).toBe(0.40);
    expect(weights.brand).toBe(0.20);
  });

  it('returns components weights', () => {
    const weights = resolveWeights('components');
    expect(weights.specs).toBe(0.30);
  });

  it('returns peripherals weights', () => {
    const weights = resolveWeights('peripherals');
    expect(weights.title).toBe(0.35);
  });

  it('falls back to laptops for unknown category', () => {
    const weights = resolveWeights('unknown-category');
    expect(weights).toEqual(resolveWeights('laptops'));
  });

  it('returns a new object (not a reference)', () => {
    const a = resolveWeights('laptops');
    const b = resolveWeights('laptops');
    expect(a).not.toBe(b);
    expect(a).toEqual(b);
  });
});