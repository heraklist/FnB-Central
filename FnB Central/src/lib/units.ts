/**
 * Unit Conversion System - Phase 4
 * 
 * Comprehensive unit handling for F&B cost calculations.
 * Supports weight (mass), volume, and count units.
 */

// ============ TYPES ============

export type MassUnit = 'kg' | 'g' | 'mg' | 'lb' | 'oz';
export type VolumeUnit = 'L' | 'ml' | 'cl' | 'dl' | 'gal' | 'fl_oz' | 'cup' | 'tbsp' | 'tsp';
export type CountUnit = 'τεμ' | 'pcs' | 'dozen';
export type Unit = MassUnit | VolumeUnit | CountUnit;

export type UnitCategory = 'mass' | 'volume' | 'count';

export interface UnitInfo {
  symbol: string;
  name: string;
  nameGr: string;
  category: UnitCategory;
  baseUnit: Unit;
  toBase: number; // Multiplier to convert to base unit
}

// ============ UNIT DEFINITIONS ============

/**
 * Complete unit registry with conversion factors
 * Base units: kg (mass), L (volume), τεμ (count)
 */
export const UNIT_REGISTRY: Record<Unit, UnitInfo> = {
  // Mass units (base: kg)
  kg: { symbol: 'kg', name: 'Kilogram', nameGr: 'Κιλό', category: 'mass', baseUnit: 'kg', toBase: 1 },
  g: { symbol: 'g', name: 'Gram', nameGr: 'Γραμμάριο', category: 'mass', baseUnit: 'kg', toBase: 0.001 },
  mg: { symbol: 'mg', name: 'Milligram', nameGr: 'Χιλιοστόγραμμο', category: 'mass', baseUnit: 'kg', toBase: 0.000001 },
  lb: { symbol: 'lb', name: 'Pound', nameGr: 'Λίμπρα', category: 'mass', baseUnit: 'kg', toBase: 0.453592 },
  oz: { symbol: 'oz', name: 'Ounce', nameGr: 'Ουγγιά', category: 'mass', baseUnit: 'kg', toBase: 0.0283495 },
  
  // Volume units (base: L)
  L: { symbol: 'L', name: 'Liter', nameGr: 'Λίτρο', category: 'volume', baseUnit: 'L', toBase: 1 },
  ml: { symbol: 'ml', name: 'Milliliter', nameGr: 'Χιλιοστόλιτρο', category: 'volume', baseUnit: 'L', toBase: 0.001 },
  cl: { symbol: 'cl', name: 'Centiliter', nameGr: 'Εκατοστόλιτρο', category: 'volume', baseUnit: 'L', toBase: 0.01 },
  dl: { symbol: 'dl', name: 'Deciliter', nameGr: 'Δεκατόλιτρο', category: 'volume', baseUnit: 'L', toBase: 0.1 },
  gal: { symbol: 'gal', name: 'Gallon (US)', nameGr: 'Γαλόνι', category: 'volume', baseUnit: 'L', toBase: 3.78541 },
  fl_oz: { symbol: 'fl oz', name: 'Fluid Ounce', nameGr: 'Υγρή Ουγγιά', category: 'volume', baseUnit: 'L', toBase: 0.0295735 },
  cup: { symbol: 'cup', name: 'Cup (US)', nameGr: 'Φλιτζάνι', category: 'volume', baseUnit: 'L', toBase: 0.236588 },
  tbsp: { symbol: 'tbsp', name: 'Tablespoon', nameGr: 'Κ. Σούπας', category: 'volume', baseUnit: 'L', toBase: 0.0147868 },
  tsp: { symbol: 'tsp', name: 'Teaspoon', nameGr: 'Κ. Γλυκού', category: 'volume', baseUnit: 'L', toBase: 0.00492892 },
  
  // Count units (base: τεμ)
  'τεμ': { symbol: 'τεμ', name: 'Piece', nameGr: 'Τεμάχιο', category: 'count', baseUnit: 'τεμ', toBase: 1 },
  pcs: { symbol: 'pcs', name: 'Pieces', nameGr: 'Τεμάχια', category: 'count', baseUnit: 'τεμ', toBase: 1 },
  dozen: { symbol: 'dz', name: 'Dozen', nameGr: 'Δωδεκάδα', category: 'count', baseUnit: 'τεμ', toBase: 12 },
};

/**
 * Common units used in F&B (subset for UI dropdowns)
 */
export const COMMON_UNITS: Unit[] = ['kg', 'g', 'L', 'ml', 'τεμ'];

/**
 * All available units grouped by category
 */
export const UNITS_BY_CATEGORY: Record<UnitCategory, Unit[]> = {
  mass: ['kg', 'g', 'mg', 'lb', 'oz'],
  volume: ['L', 'ml', 'cl', 'dl', 'gal', 'fl_oz', 'cup', 'tbsp', 'tsp'],
  count: ['τεμ', 'pcs', 'dozen'],
};

// ============ VALIDATION ============

/**
 * Check if a string is a valid unit
 */
export function isValidUnit(unit: string): unit is Unit {
  return unit in UNIT_REGISTRY;
}

/**
 * Get the category of a unit
 */
export function getUnitCategory(unit: string): UnitCategory | null {
  if (!isValidUnit(unit)) return null;
  return UNIT_REGISTRY[unit].category;
}

/**
 * Check if two units are compatible (same category)
 */
export function areUnitsCompatible(unit1: string, unit2: string): boolean {
  const cat1 = getUnitCategory(unit1);
  const cat2 = getUnitCategory(unit2);
  return cat1 !== null && cat2 !== null && cat1 === cat2;
}

// ============ CONVERSION FUNCTIONS ============

/**
 * Convert a quantity to its base unit (kg, L, or τεμ)
 * 
 * @param quantity - The amount to convert
 * @param unit - The source unit
 * @returns The quantity in base units
 * @throws Error if unit is invalid
 * 
 * @example
 * standardizeToBase(500, 'g') // returns 0.5 (kg)
 * standardizeToBase(250, 'ml') // returns 0.25 (L)
 */
export function standardizeToBase(quantity: number, unit: string): number {
  if (!isValidUnit(unit)) {
    throw new Error(`Invalid unit: ${unit}`);
  }
  
  const unitInfo = UNIT_REGISTRY[unit];
  return quantity * unitInfo.toBase;
}

/**
 * Convert from base unit to target unit
 * 
 * @param quantity - The amount in base units
 * @param targetUnit - The target unit
 * @returns The quantity in target units
 */
export function fromBase(quantity: number, targetUnit: string): number {
  if (!isValidUnit(targetUnit)) {
    throw new Error(`Invalid unit: ${targetUnit}`);
  }
  
  const unitInfo = UNIT_REGISTRY[targetUnit];
  return quantity / unitInfo.toBase;
}

/**
 * Convert quantity between any two compatible units
 * 
 * @param quantity - The amount to convert
 * @param fromUnit - The source unit
 * @param toUnit - The target unit
 * @returns The converted quantity, or original if units incompatible
 * 
 * @example
 * convertUnit(500, 'g', 'kg') // returns 0.5
 * convertUnit(1, 'L', 'ml') // returns 1000
 * convertUnit(2, 'dozen', 'τεμ') // returns 24
 * convertUnit(100, 'g', 'ml') // returns 100 (incompatible, no conversion)
 */
export function convertUnit(
  quantity: number,
  fromUnit: string,
  toUnit: string
): number {
  // Same unit, no conversion needed
  if (fromUnit === toUnit) return quantity;
  
  // Validate units
  if (!isValidUnit(fromUnit) || !isValidUnit(toUnit)) {
    return quantity;
  }
  
  // Check compatibility
  if (!areUnitsCompatible(fromUnit, toUnit)) {
    // Can't convert between different categories (e.g., kg to L)
    return quantity;
  }
  
  // Convert: source -> base -> target
  const baseQuantity = standardizeToBase(quantity, fromUnit);
  return fromBase(baseQuantity, toUnit);
}

/**
 * Smart conversion that handles common F&B scenarios
 * Converts to the most practical display unit
 * 
 * @example
 * smartConvert(0.5, 'kg') // returns { value: 500, unit: 'g' } 
 * smartConvert(1500, 'g') // returns { value: 1.5, unit: 'kg' }
 * smartConvert(0.05, 'L') // returns { value: 50, unit: 'ml' }
 */
export function smartConvert(
  quantity: number,
  unit: string
): { value: number; unit: Unit } {
  if (!isValidUnit(unit)) {
    return { value: quantity, unit: unit as Unit };
  }
  
  const category = UNIT_REGISTRY[unit].category;
  const baseValue = standardizeToBase(quantity, unit);
  
  if (category === 'mass') {
    // Use grams for small quantities, kg for larger
    if (baseValue < 0.001) return { value: baseValue * 1000000, unit: 'mg' };
    if (baseValue < 1) return { value: baseValue * 1000, unit: 'g' };
    return { value: baseValue, unit: 'kg' };
  }
  
  if (category === 'volume') {
    // Use ml for small quantities, L for larger
    if (baseValue < 0.01) return { value: baseValue * 1000, unit: 'ml' };
    if (baseValue < 1) return { value: baseValue * 1000, unit: 'ml' };
    return { value: baseValue, unit: 'L' };
  }
  
  // Count units - just return as-is
  return { value: quantity, unit: unit as Unit };
}

// ============ FORMATTING ============

/**
 * Format a quantity with its unit for display
 * 
 * @param quantity - The amount
 * @param unit - The unit
 * @param options - Formatting options
 * @returns Formatted string like "1.5 kg" or "500 g"
 */
export function formatQuantity(
  quantity: number,
  unit: string,
  options: {
    decimals?: number;
    showSymbol?: boolean;
    locale?: string;
  } = {}
): string {
  const { decimals = 2, showSymbol = true, locale = 'el-GR' } = options;
  
  const formatted = quantity.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
  
  if (!showSymbol) return formatted;
  
  const symbol = isValidUnit(unit) ? UNIT_REGISTRY[unit].symbol : unit;
  return `${formatted} ${symbol}`;
}

/**
 * Format quantity with smart unit conversion for readability
 */
export function formatQuantitySmart(
  quantity: number,
  unit: string,
  options: { decimals?: number; locale?: string } = {}
): string {
  const smart = smartConvert(quantity, unit);
  return formatQuantity(smart.value, smart.unit, options);
}

// ============ UTILITY FUNCTIONS ============

/**
 * Get all units as options for a select dropdown
 */
export function getUnitOptions(category?: UnitCategory): Array<{ value: Unit; label: string }> {
  const units = category ? UNITS_BY_CATEGORY[category] : Object.keys(UNIT_REGISTRY) as Unit[];
  
  return units.map(unit => ({
    value: unit,
    label: `${UNIT_REGISTRY[unit].symbol} - ${UNIT_REGISTRY[unit].nameGr}`,
  }));
}

/**
 * Get Greek name for a unit
 */
export function getUnitNameGr(unit: string): string {
  if (!isValidUnit(unit)) return unit;
  return UNIT_REGISTRY[unit].nameGr;
}

/**
 * Get the base unit for a given unit
 */
export function getBaseUnit(unit: string): Unit | null {
  if (!isValidUnit(unit)) return null;
  return UNIT_REGISTRY[unit].baseUnit;
}
