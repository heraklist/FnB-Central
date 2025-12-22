/**
 * Unit tests for validation.ts
 * Phase 4: Testing
 */

import { describe, it, expect } from 'vitest';
import {
  isPositiveNumber,
  isValidPercentage,
  isValidPrice,
  isNonEmptyString,
  sanitizeNumber,
  clamp,
  safeDiv,
  isNonNegative,
  safeParseInt,
  safeParseFloat,
} from './validation';

describe('isPositiveNumber', () => {
  it('should return true for positive numbers', () => {
    expect(isPositiveNumber(1)).toBe(true);
    expect(isPositiveNumber(0.5)).toBe(true);
    expect(isPositiveNumber(100)).toBe(true);
  });

  it('should return false for zero', () => {
    expect(isPositiveNumber(0)).toBe(false);
  });

  it('should return false for negative numbers', () => {
    expect(isPositiveNumber(-1)).toBe(false);
    expect(isPositiveNumber(-0.5)).toBe(false);
  });

  it('should return false for NaN', () => {
    expect(isPositiveNumber(NaN)).toBe(false);
  });
});

describe('isValidPercentage', () => {
  it('should return true for values 0-100', () => {
    expect(isValidPercentage(0)).toBe(true);
    expect(isValidPercentage(50)).toBe(true);
    expect(isValidPercentage(100)).toBe(true);
  });

  it('should return false for values outside 0-100', () => {
    expect(isValidPercentage(-1)).toBe(false);
    expect(isValidPercentage(101)).toBe(false);
  });

  it('should return false for NaN', () => {
    expect(isValidPercentage(NaN)).toBe(false);
  });
});

describe('isValidPrice', () => {
  it('should return true for non-negative numbers', () => {
    expect(isValidPrice(0)).toBe(true);
    expect(isValidPrice(10.50)).toBe(true);
    expect(isValidPrice(1000)).toBe(true);
  });

  it('should return false for negative numbers', () => {
    expect(isValidPrice(-1)).toBe(false);
    expect(isValidPrice(-0.01)).toBe(false);
  });
});

describe('isNonEmptyString', () => {
  it('should return true for non-empty strings', () => {
    expect(isNonEmptyString('hello')).toBe(true);
    expect(isNonEmptyString('  hi  ')).toBe(true);
    expect(isNonEmptyString('a')).toBe(true);
  });

  it('should return false for empty strings', () => {
    expect(isNonEmptyString('')).toBe(false);
    expect(isNonEmptyString('   ')).toBe(false);
  });
});

describe('sanitizeNumber', () => {
  it('should parse string numbers', () => {
    expect(sanitizeNumber('10.5')).toBe(10.5);
    expect(sanitizeNumber('42')).toBe(42);
  });

  it('should pass through valid numbers', () => {
    expect(sanitizeNumber(5)).toBe(5);
    expect(sanitizeNumber(0)).toBe(0);
  });

  it('should return 0 for invalid inputs', () => {
    expect(sanitizeNumber('invalid')).toBe(0);
    expect(sanitizeNumber(-5)).toBe(0);
    expect(sanitizeNumber(NaN)).toBe(0);
  });
});

describe('clamp', () => {
  it('should return value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('should return min when value is below range', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it('should return max when value is above range', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('should handle equal min and max', () => {
    expect(clamp(5, 5, 5)).toBe(5);
    expect(clamp(0, 5, 5)).toBe(5);
  });
});

describe('safeDiv', () => {
  it('should perform normal division', () => {
    expect(safeDiv(10, 2)).toBe(5);
    expect(safeDiv(100, 4)).toBe(25);
  });

  it('should return fallback for zero denominator', () => {
    expect(safeDiv(10, 0)).toBe(0);
    expect(safeDiv(10, 0, -1)).toBe(-1);
  });

  it('should handle decimal division', () => {
    expect(safeDiv(1, 3)).toBeCloseTo(0.333, 2);
  });
});

describe('isNonNegative', () => {
  it('should return true for zero and positive numbers', () => {
    expect(isNonNegative(0)).toBe(true);
    expect(isNonNegative(5)).toBe(true);
  });

  it('should return false for negative numbers', () => {
    expect(isNonNegative(-1)).toBe(false);
  });
});

describe('safeParseInt', () => {
  it('should parse valid integer strings', () => {
    expect(safeParseInt('10')).toBe(10);
    expect(safeParseInt('42')).toBe(42);
  });

  it('should return default for invalid strings', () => {
    expect(safeParseInt('invalid')).toBe(0);
    expect(safeParseInt('invalid', 5)).toBe(5);
  });

  it('should floor numbers', () => {
    expect(safeParseInt(10.9)).toBe(10);
  });
});

describe('safeParseFloat', () => {
  it('should parse valid float strings', () => {
    expect(safeParseFloat('10.5')).toBe(10.5);
    expect(safeParseFloat('3.14')).toBeCloseTo(3.14, 2);
  });

  it('should return default for invalid strings', () => {
    expect(safeParseFloat('invalid')).toBe(0);
    expect(safeParseFloat('invalid', 1.5)).toBe(1.5);
  });

  it('should pass through numbers', () => {
    expect(safeParseFloat(10.5)).toBe(10.5);
  });
});
