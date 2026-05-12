import { describe, it, expect } from 'vitest';
import { normalizeProductTitle } from './text-normalizer';

describe('normalizeProductTitle', () => {
  describe('unicode normalization + diacritics', () => {
    it('strips accents/diacritics', () => {
      // "portátil" -> "portatil" (diacritics stripped), but "portatil" is a stop word
      // so it gets removed. Test with a non-stopword instead.
      expect(normalizeProductTitle('Línea Básica')).toContain('linea');
      expect(normalizeProductTitle('Línea Básica')).toContain('basica');
    });

    it('handles ñ', () => {
      const result = normalizeProductTitle('Año 2024');
      expect(result).toContain('ano');
    });
  });

  describe('abbreviation expansion', () => {
    it('expands i7 to Core i7', () => {
      expect(normalizeProductTitle('Laptop i7 16GB')).toContain('Core i7');
    });

    it('expands r5 to Ryzen 5', () => {
      expect(normalizeProductTitle('Laptop R5 8GB')).toContain('Ryzen 5');
    });

    it('expands w11 to Windows 11', () => {
      expect(normalizeProductTitle('HP w11')).toContain('Windows 11');
    });

    it('expands fhd to Full HD', () => {
      expect(normalizeProductTitle('15.6 FHD')).toContain('Full HD');
    });

    it('expands ssd', () => {
      expect(normalizeProductTitle('512 ssd')).toContain('SSD');
    });
  });

  describe('compound token splitting', () => {
    it('splits RTX3060 to rtx 3060 (lowercased)', () => {
      expect(normalizeProductTitle('NVIDIA RTX3060')).toContain('rtx 3060');
    });

    it('splits GTX1650 to gtx 1650 (lowercased)', () => {
      expect(normalizeProductTitle('GTX1650 4GB')).toContain('gtx 1650');
    });
  });

  describe('unit normalization', () => {
    it('glues "16 GB" to "16gb" (lowercased)', () => {
      expect(normalizeProductTitle('RAM 16 GB')).toContain('16gb');
    });

    it('glues "512 GB" to "512gb" (lowercased)', () => {
      expect(normalizeProductTitle('SSD 512 GB')).toContain('512gb');
    });

    it('normalizes "15.6 pulgadas" to 15.6"', () => {
      const result = normalizeProductTitle('Pantalla 15.6 pulgadas');
      expect(result).toContain('15.6"');
    });
  });

  describe('stop word removal', () => {
    it('removes "laptop"', () => {
      const result = normalizeProductTitle('Laptop ASUS VivoBook 15');
      expect(result).not.toMatch(/\blaptop\b/i);
      expect(result).toContain('asus');
      expect(result).toContain('vivobook');
    });

    it('removes "notebook"', () => {
      const result = normalizeProductTitle('Notebook Lenovo IdeaPad');
      expect(result).not.toMatch(/\bnotebook\b/i);
    });

    it('removes color words', () => {
      const result = normalizeProductTitle('Laptop HP Negro 15.6"');
      expect(result).not.toMatch(/\bnegro\b/i);
    });

    it('removes promotional words', () => {
      const result = normalizeProductTitle('ASUS VivoBook - Oferta - Envio Gratis');
      expect(result).not.toMatch(/\boferta\b/i);
      expect(result).not.toMatch(/\benvio\b/i);
      expect(result).not.toMatch(/\bgratis\b/i);
    });
  });

  describe('full normalization pipeline', () => {
    it('normalizes a complex Peruvian laptop title', () => {
      const title =
        'Laptop ASUS VivoBook 15 OLED M1505YA-L1010W AMD Ryzen 7 7730U 16GB RAM 512GB SSD 15.6" FHD Windows 11 - Negro';
      const result = normalizeProductTitle(title);
      expect(result).toContain('asus');
      expect(result).toContain('vivobook');
      expect(result).toContain('m1505ya');
      // Abbreviations expand with original case in lowercased context
      expect(result).toMatch(/ryzen 7/i);
      expect(result).toContain('16gb');
      expect(result).toContain('512gb');
      expect(result).toMatch(/ssd/i);
      expect(result).toContain('15.6"');
      expect(result).toMatch(/full hd/i);
      expect(result).not.toMatch(/\bnegro\b/i);
      expect(result).not.toMatch(/\blaptop\b/i);
    });

    it('normalizes a MacBook title', () => {
      const title = 'MacBook Air 13" Chip M4 10-Core 16GB 256GB SSD - Azul Medianoche';
      const result = normalizeProductTitle(title);
      expect(result).toContain('macbook');
      expect(result).toContain('air');
      expect(result).toContain('13"');
      expect(result).toContain('m4');
      expect(result).toContain('16gb');
      expect(result).toContain('256gb');
      expect(result).not.toMatch(/\bazul\b/i);
    });

    it('handles separators (| / \\ -)', () => {
      const title = 'HP Pavilion 15 | i5 | 8GB/512GB SSD';
      const result = normalizeProductTitle(title);
      expect(result).toContain('hp');
      expect(result).toContain('pavilion');
      // i5 expands to Core i5 (mixed case from abbreviation map)
      expect(result).toMatch(/core i5/i);
      expect(result).toContain('8gb');
      expect(result).toContain('512gb');
    });
  });

  describe('whitespace handling', () => {
    it('collapses multiple spaces', () => {
      const result = normalizeProductTitle('ASUS   VivoBook    15');
      expect(result).not.toContain('  ');
    });

    it('trims leading/trailing whitespace', () => {
      const result = normalizeProductTitle('  ASUS VivoBook  ');
      expect(result).toBe(result.trim());
    });
  });
});