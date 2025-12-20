/**
 * Unit tests for costCalculations.ts
 * Phase 4: Testing
 */

import { describe, it, expect } from 'vitest';
import {
  convertQuantity,
  calculateFoodCost,
  getRecipePricing,
  calculateRecipeCosts,
  calculateEventTotals,
  getMonthlyFixedCosts,
} from './costCalculations';
import type { Recipe, Ingredient, Settings, Event } from '../types';

// ============ TEST FIXTURES ============

const createIngredient = (overrides: Partial<Ingredient> = {}): Ingredient => ({
  id: 1,
  name: 'Test Ingredient',
  category: 'Κρέατα',
  unit: 'kg',
  price: 10,
  waste_percent: 10,
  supplier: '',
  notes: '',
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  ...overrides,
});

const createRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  id: 1,
  name: 'Test Recipe',
  category: 'Κυρίως',
  servings: 4,
  prep_time_minutes: 60,
  instructions: '',
  notes: '',
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  ingredients: [],
  ...overrides,
});

const createSettings = (overrides: Partial<Settings> = {}): Settings => ({
  id: 1,
  mode: 'restaurant',
  labour_cost_per_hour: 15,
  overhead_monthly: 3000,
  portions_per_month: 1000,
  packaging_per_portion: 0.5,
  target_food_cost_percent: 30,
  vat_rate: 24,
  // Catering
  staff_hourly_rate: 12,
  staff_daily_rate: 80,
  staff_rate_type: 'hourly',
  transport_cost_per_km: 0.5,
  disposables_per_person: 2,
  catering_markup_percent: 50,
  // Private Chef
  chef_fee_per_hour: 50,
  chef_daily_rate: 300,
  chef_rate_type: 'hourly',
  assistant_fee_per_hour: 20,
  assistant_daily_rate: 120,
  assistant_rate_type: 'hourly',
  food_markup_percent: 30,
  // Company info
  company_name: '',
  company_email: '',
  company_phone: '',
  company_address: '',
  company_vat_number: '',
  fixed_costs_json: null,
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  ...overrides,
});

const createEvent = (overrides: Partial<Event> = {}): Event => ({
  id: 1,
  name: 'Test Event',
  client_name: 'Test Client',
  client_email: '',
  client_phone: '',
  event_date: '2024-06-15',
  event_time: '18:00',
  location: '',
  guests: 50,
  status: 'draft',
  pricing_mode: 'fixed_menu',
  notes: '',
  staff_count: 3,
  staff_hours: 8,
  transport_km: 20,
  equipment_cost: 100,
  include_staff_in_price: true,
  recipes: [],
  created_at: '2024-01-01',
  updated_at: '2024-01-01',
  ...overrides,
});

// ============ TESTS ============

describe('convertQuantity', () => {
  it('should return same quantity when units match', () => {
    expect(convertQuantity(100, 'kg', 'kg')).toBe(100);
    expect(convertQuantity(500, 'g', 'g')).toBe(500);
  });

  it('should convert g to kg', () => {
    expect(convertQuantity(1000, 'g', 'kg')).toBe(1);
    expect(convertQuantity(500, 'g', 'kg')).toBe(0.5);
  });

  it('should convert kg to g', () => {
    expect(convertQuantity(1, 'kg', 'g')).toBe(1000);
    expect(convertQuantity(0.5, 'kg', 'g')).toBe(500);
  });

  it('should convert ml to L', () => {
    expect(convertQuantity(1000, 'ml', 'L')).toBe(1);
    expect(convertQuantity(250, 'ml', 'L')).toBe(0.25);
  });

  it('should convert L to ml', () => {
    expect(convertQuantity(1, 'L', 'ml')).toBe(1000);
    expect(convertQuantity(0.5, 'L', 'ml')).toBe(500);
  });

  it('should return original quantity for unknown conversions', () => {
    expect(convertQuantity(100, 'τεμ', 'kg')).toBe(100);
  });
});

describe('calculateFoodCost', () => {
  it('should return 0 for recipe with no ingredients', () => {
    const recipe = createRecipe({ ingredients: [] });
    const ingredients: Ingredient[] = [];
    
    expect(calculateFoodCost(recipe, ingredients)).toBe(0);
  });

  it('should calculate food cost with waste percentage', () => {
    const ingredients = [
      createIngredient({ id: 1, price: 10, waste_percent: 10, unit: 'kg' }),
    ];
    const recipe = createRecipe({
      ingredients: [
        { ingredient_id: 1, quantity: 1, unit: 'kg', ingredient_name: 'Test' },
      ],
    });
    
    // 1kg * 10€ * 1.10 (waste) = 11€
    expect(calculateFoodCost(recipe, ingredients)).toBe(11);
  });

  it('should handle unit conversion (g to kg)', () => {
    const ingredients = [
      createIngredient({ id: 1, price: 10, waste_percent: 0, unit: 'kg' }),
    ];
    const recipe = createRecipe({
      ingredients: [
        { ingredient_id: 1, quantity: 500, unit: 'g', ingredient_name: 'Test' },
      ],
    });
    
    // 500g = 0.5kg * 10€ = 5€
    expect(calculateFoodCost(recipe, ingredients)).toBe(5);
  });

  it('should sum multiple ingredients', () => {
    const ingredients = [
      createIngredient({ id: 1, price: 10, waste_percent: 0, unit: 'kg' }),
      createIngredient({ id: 2, price: 5, waste_percent: 0, unit: 'kg' }),
    ];
    const recipe = createRecipe({
      ingredients: [
        { ingredient_id: 1, quantity: 1, unit: 'kg', ingredient_name: 'Ing 1' },
        { ingredient_id: 2, quantity: 2, unit: 'kg', ingredient_name: 'Ing 2' },
      ],
    });
    
    // 1*10 + 2*5 = 20€
    expect(calculateFoodCost(recipe, ingredients)).toBe(20);
  });

  it('should skip missing ingredients', () => {
    const ingredients = [
      createIngredient({ id: 1, price: 10, waste_percent: 0, unit: 'kg' }),
    ];
    const recipe = createRecipe({
      ingredients: [
        { ingredient_id: 1, quantity: 1, unit: 'kg', ingredient_name: 'Exists' },
        { ingredient_id: 999, quantity: 1, unit: 'kg', ingredient_name: 'Missing' },
      ],
    });
    
    expect(calculateFoodCost(recipe, ingredients)).toBe(10);
  });
});

describe('getRecipePricing', () => {
  it('should return zeros when settings is null', () => {
    const recipe = createRecipe();
    const ingredients: Ingredient[] = [];
    
    const result = getRecipePricing(recipe, ingredients, null);
    
    expect(result.pricePerServing).toBe(0);
    expect(result.costPerServing).toBe(0);
  });

  it('should calculate restaurant mode pricing', () => {
    const ingredients = [
      createIngredient({ id: 1, price: 10, waste_percent: 0, unit: 'kg' }),
    ];
    const recipe = createRecipe({
      servings: 4,
      prep_time_minutes: 60,
      ingredients: [
        { ingredient_id: 1, quantity: 1, unit: 'kg', ingredient_name: 'Test' },
      ],
    });
    const settings = createSettings({ mode: 'restaurant' });
    
    const result = getRecipePricing(recipe, ingredients, settings);
    
    expect(result.costPerServing).toBeGreaterThan(0);
    expect(result.pricePerServing).toBeGreaterThan(result.costPerServing);
  });

  it('should calculate catering mode pricing', () => {
    const ingredients = [
      createIngredient({ id: 1, price: 10, waste_percent: 0, unit: 'kg' }),
    ];
    const recipe = createRecipe({
      servings: 4,
      ingredients: [
        { ingredient_id: 1, quantity: 1, unit: 'kg', ingredient_name: 'Test' },
      ],
    });
    const settings = createSettings({ mode: 'catering', catering_markup_percent: 50 });
    
    const result = getRecipePricing(recipe, ingredients, settings);
    
    expect(result.costPerServing).toBeGreaterThan(0);
    expect(result.pricePerServing).toBeGreaterThan(result.costPerServing);
  });

  it('should calculate private_chef mode pricing', () => {
    const ingredients = [
      createIngredient({ id: 1, price: 10, waste_percent: 0, unit: 'kg' }),
    ];
    const recipe = createRecipe({
      servings: 4,
      prep_time_minutes: 60,
      ingredients: [
        { ingredient_id: 1, quantity: 1, unit: 'kg', ingredient_name: 'Test' },
      ],
    });
    const settings = createSettings({ mode: 'private_chef' });
    
    const result = getRecipePricing(recipe, ingredients, settings);
    
    expect(result.costPerServing).toBeGreaterThan(0);
    expect(result.pricePerServing).toBeGreaterThan(0);
  });

  it('should guard against zero servings', () => {
    const recipe = createRecipe({ servings: 0 });
    const settings = createSettings();
    
    const result = getRecipePricing(recipe, [], settings);
    
    // Should use Math.max(servings, 1) = 1
    expect(Number.isFinite(result.costPerServing)).toBe(true);
  });
});

describe('calculateRecipeCosts', () => {
  it('should return null when settings is null', () => {
    const recipe = createRecipe();
    expect(calculateRecipeCosts(recipe, [], null)).toBeNull();
  });

  it('should return null when servings <= 0', () => {
    const recipe = createRecipe({ servings: 0 });
    const settings = createSettings();
    
    expect(calculateRecipeCosts(recipe, [], settings)).toBeNull();
  });

  it('should return null in restaurant mode when portions_per_month <= 0', () => {
    const recipe = createRecipe();
    const settings = createSettings({ mode: 'restaurant', portions_per_month: 0 });
    
    expect(calculateRecipeCosts(recipe, [], settings)).toBeNull();
  });

  it('should return restaurant costs with correct mode', () => {
    const recipe = createRecipe({ servings: 4 });
    const settings = createSettings({ mode: 'restaurant' });
    
    const result = calculateRecipeCosts(recipe, [], settings);
    
    expect(result).not.toBeNull();
    expect(result?.mode).toBe('restaurant');
    if (result?.mode === 'restaurant') {
      expect(result.labourCost).toBeGreaterThanOrEqual(0);
      expect(result.overheadCost).toBeGreaterThanOrEqual(0);
      expect(result.packagingCost).toBeGreaterThanOrEqual(0);
    }
  });

  it('should return catering costs with correct mode', () => {
    const recipe = createRecipe({ servings: 4 });
    const settings = createSettings({ mode: 'catering' });
    
    const result = calculateRecipeCosts(recipe, [], settings);
    
    expect(result).not.toBeNull();
    expect(result?.mode).toBe('catering');
    if (result?.mode === 'catering') {
      expect(result.disposablesCost).toBeGreaterThanOrEqual(0);
      expect(result.staffHourlyRate).toBe(12);
    }
  });

  it('should return private_chef costs with correct mode', () => {
    const recipe = createRecipe({ servings: 4, prep_time_minutes: 120 });
    const settings = createSettings({ mode: 'private_chef', chef_fee_per_hour: 50 });
    
    const result = calculateRecipeCosts(recipe, [], settings);
    
    expect(result).not.toBeNull();
    expect(result?.mode).toBe('private_chef');
    if (result?.mode === 'private_chef') {
      expect(result.prepTimeHours).toBe(2);
      expect(result.chefFeePerHour).toBe(50);
    }
  });
});

describe('calculateEventTotals', () => {
  it('should handle event with no recipes', () => {
    const event = createEvent({ recipes: [], guests: 10 });
    const settings = createSettings();
    
    const result = calculateEventTotals(event, [], [], settings);
    
    expect(result.baseTotal).toBe(0);
    expect(result.costTotal).toBe(0);
  });

  it('should calculate staff cost with hourly rate', () => {
    const event = createEvent({
      staff_count: 3,
      staff_hours: 8,
      recipes: [],
    });
    const settings = createSettings({
      staff_rate_type: 'hourly',
      staff_hourly_rate: 12,
    });
    
    const result = calculateEventTotals(event, [], [], settings);
    
    // 3 staff * 8 hours * 12€/hour = 288€
    expect(result.staffCost).toBe(288);
  });

  it('should calculate staff cost with daily rate', () => {
    const event = createEvent({
      staff_count: 3,
      staff_hours: 8,
      recipes: [],
    });
    const settings = createSettings({
      staff_rate_type: 'daily',
      staff_daily_rate: 80,
    });
    
    const result = calculateEventTotals(event, [], [], settings);
    
    // 3 staff * 80€/day = 240€
    expect(result.staffCost).toBe(240);
  });

  it('should calculate transport cost', () => {
    const event = createEvent({
      transport_km: 50,
      recipes: [],
    });
    const settings = createSettings({ transport_cost_per_km: 0.5 });
    
    const result = calculateEventTotals(event, [], [], settings);
    
    // 50km * 0.5€/km = 25€
    expect(result.transportCost).toBe(25);
  });

  it('should include equipment cost', () => {
    const event = createEvent({
      equipment_cost: 150,
      recipes: [],
    });
    const settings = createSettings();
    
    const result = calculateEventTotals(event, [], [], settings);
    
    expect(result.equipmentCost).toBe(150);
  });

  it('should calculate per guest correctly', () => {
    const event = createEvent({
      guests: 25,
      recipes: [],
      staff_count: 0,
      transport_km: 0,
      equipment_cost: 250, // Only fixed cost
      include_staff_in_price: false,
    });
    const settings = createSettings();
    
    const result = calculateEventTotals(event, [], [], settings);
    
    // 250€ / 25 guests = 10€ per guest
    expect(result.perGuest).toBe(10);
  });

  it('should guard against zero guests', () => {
    const event = createEvent({ guests: 0, recipes: [] });
    const settings = createSettings();
    
    const result = calculateEventTotals(event, [], [], settings);
    
    // Should use Math.max(guests, 1) = 1
    expect(Number.isFinite(result.perGuest)).toBe(true);
  });

  it('should use price_override when provided', () => {
    const recipes = [createRecipe({ id: 1, servings: 1 })];
    const event = createEvent({
      guests: 10,
      pricing_mode: 'fixed_menu',
      recipes: [
        {
          recipe_id: 1,
          recipe_name: 'Test',
          servings: 10,
          price_override: 25, // Override price
        },
      ],
      staff_count: 0,
      transport_km: 0,
      equipment_cost: 0,
      include_staff_in_price: false,
    });
    const settings = createSettings({ mode: 'catering' });
    
    const result = calculateEventTotals(event, recipes, [], settings);
    
    // 10 servings * 25€ = 250€
    expect(result.baseTotal).toBe(250);
  });

  it('should calculate profit margin', () => {
    const event = createEvent({
      guests: 10,
      recipes: [],
      equipment_cost: 100,
      staff_count: 0,
      transport_km: 0,
      include_staff_in_price: false,
    });
    const settings = createSettings();
    
    const result = calculateEventTotals(event, [], [], settings);
    
    // When total = 100 and costTotal = 0, profit margin should be calculated
    expect(result.profitMargin).toBeGreaterThanOrEqual(0);
    expect(result.profitMargin).toBeLessThanOrEqual(100);
  });
});

describe('getMonthlyFixedCosts', () => {
  it('should return 0 when settings is null', () => {
    expect(getMonthlyFixedCosts(null)).toBe(0);
  });

  it('should return 0 when fixed_costs_json is null', () => {
    const settings = createSettings({ fixed_costs_json: null });
    expect(getMonthlyFixedCosts(settings)).toBe(0);
  });

  it('should calculate monthly costs from JSON', () => {
    const fixedCosts = [
      { id: '1', name: 'Rent', category: 'Ενοίκιο', amount: 1000, frequency: 'monthly' as const },
      { id: '2', name: 'Insurance', category: 'Ασφάλεια', amount: 1200, frequency: 'yearly' as const },
    ];
    const settings = createSettings({
      fixed_costs_json: JSON.stringify(fixedCosts),
    });
    
    const result = getMonthlyFixedCosts(settings);
    
    // 1000 + 1200/12 = 1100
    expect(result).toBe(1100);
  });
});
