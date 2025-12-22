/**
 * Unit Tests for lib/units.ts
 * Phase 4: Unit Conversions System
 */

import { describe, it, expect } from 'vitest';
import {
  isValidUnit,
  getUnitCategory,
  areUnitsCompatible,
  standardizeToBase,
  fromBase,
  convertUnit,
  smartConvert,
  formatQuantity,
  formatQuantitySmart,
  getUnitOptions,
  getUnitNameGr,
  getBaseUnit,
  UNIT_REGISTRY,
  COMMON_UNITS,
  UNITS_BY_CATEGORY,
} from './units';

describe('Unit Registry', () => {
  it('should have all common units defined', () => {
    COMMON_UNITS.forEach(unit => {
      expect(UNIT_REGISTRY[unit]).toBeDefined();
    });
  });

  it('should have correct base units', () => {
    expect(UNIT_REGISTRY['kg'].baseUnit).toBe('kg');
    expect(UNIT_REGISTRY['g'].baseUnit).toBe('kg');
    expect(UNIT_REGISTRY['L'].baseUnit).toBe('L');
    expect(UNIT_REGISTRY['ml'].baseUnit).toBe('L');
    expect(UNIT_REGISTRY['τεμ'].baseUnit).toBe('τεμ');
  });

  it('should have correct conversion factors', () => {
    expect(UNIT_REGISTRY['kg'].toBase).toBe(1);
    expect(UNIT_REGISTRY['g'].toBase).toBe(0.001);
    expect(UNIT_REGISTRY['mg'].toBase).toBe(0.000001);
    expect(UNIT_REGISTRY['L'].toBase).toBe(1);
    expect(UNIT_REGISTRY['ml'].toBase).toBe(0.001);
    expect(UNIT_REGISTRY['dozen'].toBase).toBe(12);
  });
});

describe('isValidUnit', () => {
  it('should return true for valid units', () => {
    expect(isValidUnit('kg')).toBe(true);
    expect(isValidUnit('g')).toBe(true);
    expect(isValidUnit('L')).toBe(true);
    expect(isValidUnit('ml')).toBe(true);
    expect(isValidUnit('τεμ')).toBe(true);
    expect(isValidUnit('dozen')).toBe(true);
  });

  it('should return false for invalid units', () => {
    expect(isValidUnit('invalid')).toBe(false);
    expect(isValidUnit('')).toBe(false);
    expect(isValidUnit('KG')).toBe(false); // case sensitive
    expect(isValidUnit('kilos')).toBe(false);
  });
});

describe('getUnitCategory', () => {
  it('should return correct category for mass units', () => {
    expect(getUnitCategory('kg')).toBe('mass');
    expect(getUnitCategory('g')).toBe('mass');
    expect(getUnitCategory('mg')).toBe('mass');
    expect(getUnitCategory('lb')).toBe('mass');
    expect(getUnitCategory('oz')).toBe('mass');
  });

  it('should return correct category for volume units', () => {
    expect(getUnitCategory('L')).toBe('volume');
    expect(getUnitCategory('ml')).toBe('volume');
    expect(getUnitCategory('cl')).toBe('volume');
    expect(getUnitCategory('cup')).toBe('volume');
    expect(getUnitCategory('tbsp')).toBe('volume');
  });

  it('should return correct category for count units', () => {
    expect(getUnitCategory('τεμ')).toBe('count');
    expect(getUnitCategory('pcs')).toBe('count');
    expect(getUnitCategory('dozen')).toBe('count');
  });

  it('should return null for invalid units', () => {
    expect(getUnitCategory('invalid')).toBeNull();
    expect(getUnitCategory('')).toBeNull();
  });
});

describe('areUnitsCompatible', () => {
  it('should return true for same category units', () => {
    expect(areUnitsCompatible('kg', 'g')).toBe(true);
    expect(areUnitsCompatible('g', 'mg')).toBe(true);
    expect(areUnitsCompatible('L', 'ml')).toBe(true);
    expect(areUnitsCompatible('τεμ', 'dozen')).toBe(true);
  });

  it('should return false for different category units', () => {
    expect(areUnitsCompatible('kg', 'L')).toBe(false);
    expect(areUnitsCompatible('g', 'ml')).toBe(false);
    expect(areUnitsCompatible('τεμ', 'kg')).toBe(false);
  });

  it('should return false for invalid units', () => {
    expect(areUnitsCompatible('kg', 'invalid')).toBe(false);
    expect(areUnitsCompatible('invalid', 'g')).toBe(false);
  });
});

describe('standardizeToBase', () => {
  describe('mass conversions', () => {
    it('should convert g to kg', () => {
      expect(standardizeToBase(1000, 'g')).toBe(1);
      expect(standardizeToBase(500, 'g')).toBe(0.5);
      expect(standardizeToBase(250, 'g')).toBe(0.25);
    });

    it('should keep kg as kg', () => {
      expect(standardizeToBase(1, 'kg')).toBe(1);
      expect(standardizeToBase(2.5, 'kg')).toBe(2.5);
    });

    it('should convert mg to kg', () => {
      expect(standardizeToBase(1000000, 'mg')).toBe(1);
      expect(standardizeToBase(1000, 'mg')).toBe(0.001);
    });

    it('should convert lb to kg', () => {
      expect(standardizeToBase(1, 'lb')).toBeCloseTo(0.453592, 5);
      expect(standardizeToBase(2.2, 'lb')).toBeCloseTo(0.997902, 4);
    });
  });

  describe('volume conversions', () => {
    it('should convert ml to L', () => {
      expect(standardizeToBase(1000, 'ml')).toBe(1);
      expect(standardizeToBase(250, 'ml')).toBe(0.25);
    });

    it('should keep L as L', () => {
      expect(standardizeToBase(1, 'L')).toBe(1);
      expect(standardizeToBase(0.5, 'L')).toBe(0.5);
    });

    it('should convert cl to L', () => {
      expect(standardizeToBase(100, 'cl')).toBe(1);
      expect(standardizeToBase(25, 'cl')).toBe(0.25);
    });
  });

  describe('count conversions', () => {
    it('should keep τεμ as is', () => {
      expect(standardizeToBase(5, 'τεμ')).toBe(5);
      expect(standardizeToBase(12, 'τεμ')).toBe(12);
    });

    it('should convert dozen to τεμ', () => {
      expect(standardizeToBase(1, 'dozen')).toBe(12);
      expect(standardizeToBase(2, 'dozen')).toBe(24);
    });
  });

  it('should throw error for invalid unit', () => {
    expect(() => standardizeToBase(100, 'invalid')).toThrow('Invalid unit: invalid');
  });
});

describe('fromBase', () => {
  it('should convert from kg to g', () => {
    expect(fromBase(1, 'g')).toBe(1000);
    expect(fromBase(0.5, 'g')).toBe(500);
  });

  it('should convert from L to ml', () => {
    expect(fromBase(1, 'ml')).toBe(1000);
    expect(fromBase(0.25, 'ml')).toBe(250);
  });

  it('should throw error for invalid unit', () => {
    expect(() => fromBase(100, 'invalid')).toThrow('Invalid unit: invalid');
  });
});

describe('convertUnit', () => {
  describe('mass conversions', () => {
    it('should convert g to kg', () => {
      expect(convertUnit(1000, 'g', 'kg')).toBe(1);
      expect(convertUnit(500, 'g', 'kg')).toBe(0.5);
    });

    it('should convert kg to g', () => {
      expect(convertUnit(1, 'kg', 'g')).toBe(1000);
      expect(convertUnit(0.5, 'kg', 'g')).toBe(500);
    });

    it('should convert lb to kg', () => {
      expect(convertUnit(1, 'lb', 'kg')).toBeCloseTo(0.453592, 5);
    });

    it('should convert oz to g', () => {
      expect(convertUnit(1, 'oz', 'g')).toBeCloseTo(28.3495, 3);
    });
  });

  describe('volume conversions', () => {
    it('should convert ml to L', () => {
      expect(convertUnit(1000, 'ml', 'L')).toBe(1);
      expect(convertUnit(250, 'ml', 'L')).toBe(0.25);
    });

    it('should convert L to ml', () => {
      expect(convertUnit(1, 'L', 'ml')).toBe(1000);
      expect(convertUnit(0.5, 'L', 'ml')).toBe(500);
    });

    it('should convert cups to ml', () => {
      expect(convertUnit(1, 'cup', 'ml')).toBeCloseTo(236.588, 2);
    });
  });

  describe('count conversions', () => {
    it('should convert dozen to τεμ', () => {
      expect(convertUnit(1, 'dozen', 'τεμ')).toBe(12);
      expect(convertUnit(2, 'dozen', 'τεμ')).toBe(24);
    });

    it('should convert τεμ to dozen', () => {
      expect(convertUnit(12, 'τεμ', 'dozen')).toBe(1);
      expect(convertUnit(24, 'τεμ', 'dozen')).toBe(2);
    });
  });

  describe('edge cases', () => {
    it('should return same value for same unit', () => {
      expect(convertUnit(500, 'g', 'g')).toBe(500);
      expect(convertUnit(1.5, 'L', 'L')).toBe(1.5);
    });

    it('should return original value for incompatible units', () => {
      expect(convertUnit(100, 'g', 'ml')).toBe(100);
      expect(convertUnit(5, 'τεμ', 'kg')).toBe(5);
    });

    it('should return original value for invalid units', () => {
      expect(convertUnit(100, 'invalid', 'kg')).toBe(100);
      expect(convertUnit(100, 'kg', 'invalid')).toBe(100);
    });

    it('should handle zero', () => {
      expect(convertUnit(0, 'g', 'kg')).toBe(0);
    });

    it('should handle very small numbers', () => {
      expect(convertUnit(0.001, 'kg', 'g')).toBe(1);
    });
  });
});

describe('smartConvert', () => {
  it('should convert small mass to grams', () => {
    const result = smartConvert(0.5, 'kg');
    expect(result.value).toBe(500);
    expect(result.unit).toBe('g');
  });

  it('should keep large mass in kg', () => {
    const result = smartConvert(2.5, 'kg');
    expect(result.value).toBe(2.5);
    expect(result.unit).toBe('kg');
  });

  it('should convert large grams to kg', () => {
    const result = smartConvert(1500, 'g');
    expect(result.value).toBe(1.5);
    expect(result.unit).toBe('kg');
  });

  it('should convert very small mass to mg', () => {
    const result = smartConvert(0.0005, 'kg');
    expect(result.value).toBe(500);
    expect(result.unit).toBe('mg');
  });

  it('should convert small volume to ml', () => {
    const result = smartConvert(0.05, 'L');
    expect(result.value).toBe(50);
    expect(result.unit).toBe('ml');
  });

  it('should keep count units as-is', () => {
    const result = smartConvert(5, 'τεμ');
    expect(result.value).toBe(5);
    expect(result.unit).toBe('τεμ');
  });

  it('should handle invalid units gracefully', () => {
    const result = smartConvert(100, 'invalid' as any);
    expect(result.value).toBe(100);
  });
});

describe('formatQuantity', () => {
  it('should format with default options', () => {
    expect(formatQuantity(1.5, 'kg')).toBe('1,5 kg');
    expect(formatQuantity(500, 'g')).toBe('500 g');
  });

  it('should respect decimal option', () => {
    expect(formatQuantity(1.5678, 'kg', { decimals: 1 })).toBe('1,6 kg');
    expect(formatQuantity(1.5678, 'kg', { decimals: 0 })).toBe('2 kg');
  });

  it('should hide symbol when requested', () => {
    expect(formatQuantity(500, 'g', { showSymbol: false })).toBe('500');
  });

  it('should handle invalid units', () => {
    expect(formatQuantity(100, 'invalid')).toBe('100 invalid');
  });
});

describe('formatQuantitySmart', () => {
  it('should format with smart conversion', () => {
    expect(formatQuantitySmart(0.5, 'kg')).toBe('500 g');
    expect(formatQuantitySmart(1500, 'g')).toBe('1,5 kg');
  });
});

describe('getUnitOptions', () => {
  it('should return all units when no category specified', () => {
    const options = getUnitOptions();
    expect(options.length).toBeGreaterThan(10);
  });

  it('should return only mass units when category is mass', () => {
    const options = getUnitOptions('mass');
    expect(options).toHaveLength(UNITS_BY_CATEGORY.mass.length);
    options.forEach(opt => {
      expect(UNIT_REGISTRY[opt.value].category).toBe('mass');
    });
  });

  it('should return only volume units when category is volume', () => {
    const options = getUnitOptions('volume');
    expect(options).toHaveLength(UNITS_BY_CATEGORY.volume.length);
  });

  it('should have correct label format', () => {
    const options = getUnitOptions('mass');
    const kgOption = options.find(o => o.value === 'kg');
    expect(kgOption?.label).toBe('kg - Κιλό');
  });
});

describe('getUnitNameGr', () => {
  it('should return Greek name for valid units', () => {
    expect(getUnitNameGr('kg')).toBe('Κιλό');
    expect(getUnitNameGr('g')).toBe('Γραμμάριο');
    expect(getUnitNameGr('L')).toBe('Λίτρο');
    expect(getUnitNameGr('ml')).toBe('Χιλιοστόλιτρο');
    expect(getUnitNameGr('τεμ')).toBe('Τεμάχιο');
  });

  it('should return input for invalid units', () => {
    expect(getUnitNameGr('invalid')).toBe('invalid');
  });
});

describe('getBaseUnit', () => {
  it('should return correct base unit', () => {
    expect(getBaseUnit('g')).toBe('kg');
    expect(getBaseUnit('kg')).toBe('kg');
    expect(getBaseUnit('ml')).toBe('L');
    expect(getBaseUnit('L')).toBe('L');
    expect(getBaseUnit('dozen')).toBe('τεμ');
  });

  it('should return null for invalid units', () => {
    expect(getBaseUnit('invalid')).toBeNull();
  });
});
