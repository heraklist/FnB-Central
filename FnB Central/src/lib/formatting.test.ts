/**
 * Unit Tests for lib/formatting.ts
 * Phase 7: Robustness & Polish
 */

import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatCurrencyPerUnit,
  formatPriceRange,
  formatNumber,
  formatInteger,
  formatPercent,
  formatDate,
  formatDuration,
  formatQuantityWithUnit,
  formatCompact,
} from './formatting';

describe('formatCurrency', () => {
  it('should format currency with default options (Greek locale, EUR)', () => {
    const result = formatCurrency(1234.56);
    expect(result).toContain('1.234,56');
    expect(result).toContain('€');
  });

  it('should handle zero', () => {
    expect(formatCurrency(0)).toContain('0,00');
  });

  it('should handle null/undefined', () => {
    expect(formatCurrency(null)).toContain('0,00');
    expect(formatCurrency(undefined)).toContain('0,00');
  });

  it('should hide symbol when requested', () => {
    const result = formatCurrency(100, { showSymbol: false });
    expect(result).toBe('100,00');
    expect(result).not.toContain('€');
  });

  it('should respect decimal option', () => {
    const result = formatCurrency(100.999, { decimals: 1, showSymbol: false });
    expect(result).toBe('101,0');
  });
});

describe('formatCurrencyPerUnit', () => {
  it('should format with unit suffix', () => {
    const result = formatCurrencyPerUnit(12.5, 'kg');
    expect(result).toContain('12,50');
    expect(result).toContain('/kg');
  });
});

describe('formatPriceRange', () => {
  it('should format range when min != max', () => {
    const result = formatPriceRange(10, 20, { showSymbol: false });
    expect(result).toContain('10,00');
    expect(result).toContain('20,00');
    expect(result).toContain('-');
  });

  it('should return single value when min == max', () => {
    const result = formatPriceRange(15, 15, { showSymbol: false });
    expect(result).toBe('15,00');
    expect(result).not.toContain('-');
  });
});

describe('formatNumber', () => {
  it('should format with Greek locale separators', () => {
    expect(formatNumber(1234.56)).toBe('1.234,56');
  });

  it('should handle null/undefined', () => {
    expect(formatNumber(null)).toBe('0');
    expect(formatNumber(undefined)).toBe('0');
  });

  it('should respect decimal option', () => {
    expect(formatNumber(1.5678, { decimals: 1 })).toBe('1,6');
  });
});

describe('formatInteger', () => {
  it('should format without decimals', () => {
    expect(formatInteger(1234.99)).toBe('1.235');
  });
});

describe('formatPercent', () => {
  it('should format percentage', () => {
    expect(formatPercent(50)).toBe('50%');
  });

  it('should convert decimal to percentage', () => {
    expect(formatPercent(0.5, true)).toBe('50%');
  });

  it('should handle null/undefined', () => {
    expect(formatPercent(null)).toBe('0%');
  });

  it('should respect decimals option', () => {
    expect(formatPercent(33.333, false, { decimals: 1 })).toBe('33,3%');
  });
});

describe('formatDate', () => {
  it('should format date string', () => {
    const result = formatDate('2024-12-20');
    // Short format may show 2-digit year (20/12/24) depending on locale
    expect(result).toContain('20');
    expect(result).toContain('12');
  });

  it('should handle null/undefined', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate(undefined)).toBe('-');
  });

  it('should handle invalid date', () => {
    expect(formatDate('invalid')).toBe('-');
  });
});

describe('formatDuration', () => {
  it('should format minutes only', () => {
    expect(formatDuration(45)).toBe('45λ');
  });

  it('should format hours only', () => {
    expect(formatDuration(120)).toBe('2ώ');
  });

  it('should format hours and minutes', () => {
    expect(formatDuration(90)).toBe('1ώ 30λ');
  });

  it('should handle null/undefined/zero', () => {
    expect(formatDuration(null)).toBe('-');
    expect(formatDuration(0)).toBe('-');
  });
});

describe('formatQuantityWithUnit', () => {
  it('should format quantity with unit', () => {
    expect(formatQuantityWithUnit(1.5, 'kg')).toBe('1,5 kg');
  });

  it('should handle null/undefined', () => {
    expect(formatQuantityWithUnit(null, 'kg')).toBe('-');
  });
});

describe('formatCompact', () => {
  it('should format large numbers compactly', () => {
    // Note: compact notation in Greek may vary
    const result = formatCompact(1500);
    expect(result.length).toBeLessThan(10);
  });

  it('should handle null/undefined', () => {
    expect(formatCompact(null)).toBe('0');
  });
});
