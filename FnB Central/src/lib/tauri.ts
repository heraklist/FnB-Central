import { invoke } from '@tauri-apps/api/core';
import type { Ingredient, Recipe, Settings, Event, EventStatus, PriceHistory, PriceStats, EncryptionStatus } from '../types';

// ============ ENCRYPTION API ============

export async function getEncryptionStatus(): Promise<EncryptionStatus> {
  return invoke<EncryptionStatus>('get_encryption_status');
}

export async function exportEncryptionKey(): Promise<string> {
  return invoke<string>('export_encryption_key');
}

export async function importEncryptionKey(key: string): Promise<void> {
  return invoke<void>('import_encryption_key', { key });
}

export async function verifyEncryptionKey(key: string): Promise<boolean> {
  return invoke<boolean>('verify_encryption_key', { key });
}

export async function changeEncryptionKey(newKey: string): Promise<void> {
  return invoke<void>('change_encryption_key', { newKey });
}

export async function needsEncryptionMigration(): Promise<boolean> {
  return invoke<boolean>('needs_encryption_migration');
}

// ============ INGREDIENTS API ============

export async function getIngredients(): Promise<Ingredient[]> {
  return invoke<Ingredient[]>('get_ingredients');
}

export async function getIngredient(id: number): Promise<Ingredient> {
  return invoke<Ingredient>('get_ingredient', { id });
}

export async function createIngredient(ingredient: Ingredient): Promise<number> {
  return invoke<number>('create_ingredient', { ingredient });
}

export async function updateIngredient(ingredient: Ingredient): Promise<void> {
  return invoke<void>('update_ingredient', { ingredient });
}

export async function deleteIngredient(id: number): Promise<void> {
  return invoke<void>('delete_ingredient', { id });
}

export async function searchIngredients(query: string): Promise<Ingredient[]> {
  return invoke<Ingredient[]>('search_ingredients', { query });
}

// ============ RECIPES API ============

export async function getRecipes(): Promise<Recipe[]> {
  return invoke<Recipe[]>('get_recipes');
}

export async function getRecipe(id: number): Promise<Recipe> {
  return invoke<Recipe>('get_recipe', { id });
}

export async function createRecipe(recipe: Recipe): Promise<number> {
  return invoke<number>('create_recipe', { recipe });
}

export async function updateRecipe(recipe: Recipe): Promise<void> {
  return invoke<void>('update_recipe', { recipe });
}

export async function deleteRecipe(id: number): Promise<void> {
  return invoke<void>('delete_recipe', { id });
}

export async function duplicateRecipe(recipeId: number): Promise<number> {
  return invoke<number>('duplicate_recipe', { recipeId });
}

export async function scaleRecipe(recipeId: number, newServings: number): Promise<void> {
  return invoke<void>('scale_recipe', { recipeId, newServings });
}

// ============ EVENTS API ============

export async function getEvents(): Promise<Event[]> {
  return invoke<Event[]>('get_events');
}

export async function getEvent(id: number): Promise<Event> {
  return invoke<Event>('get_event', { eventId: id });
}

export async function createEvent(event: Event): Promise<number> {
  return invoke<number>('create_event', { event });
}

export async function updateEvent(event: Event): Promise<void> {
  return invoke<void>('update_event', { event });
}

export async function deleteEvent(eventId: number): Promise<void> {
  return invoke<void>('delete_event', { eventId });
}

export async function updateEventStatus(eventId: number, status: EventStatus): Promise<void> {
  return invoke<void>('update_event_status', { eventId, status });
}

export async function duplicateEvent(eventId: number): Promise<number> {
  return invoke<number>('duplicate_event', { eventId });
}

export interface QuotePdfData {
  event_name: string;
  event_date?: string | null;
  event_location?: string | null;
  client_name?: string | null;
  client_email?: string | null;
  client_phone?: string | null;
  guests: number;
  menu_items: { name: string; servings: number; price: number }[];
  food_cost: number;
  staff_cost: number;
  transport_cost: number;
  equipment_cost: number;
  subtotal: number;
  vat_percent: number;
  vat_amount: number;
  total: number;
  price_per_person: number;
  notes?: string | null;
  company_name: string;
  company_info: string;
}

export async function exportEventPdf(quoteData: QuotePdfData): Promise<string> {
  return invoke<string>('export_event_pdf', { quoteData });
}

// ============ SETTINGS API ============

export async function getSettings(): Promise<Settings> {
  return invoke<Settings>('get_settings');
}

export async function updateSettings(settings: Settings): Promise<void> {
  return invoke<void>('update_settings', { settings });
}

// ============ BACKUP API (FnB Cost Calculator) ============

export async function saveBackupToFile(): Promise<string> {
  return invoke<string>('save_backup_to_file');
}

export async function loadBackupFromFile(): Promise<string> {
  return invoke<string>('load_backup_from_file');
}

// ============ F&B RECIPE MANAGER PRO IMPORT ============

export async function loadFnbRecipeManagerJson(): Promise<string> {
  return invoke<string>('load_fnb_recipe_manager_json');
}

export async function loadFnbRecipeManagerCsv(): Promise<string> {
  return invoke<string>('load_fnb_recipe_manager_csv');
}

// ============ SIMPLE CSV IMPORT ============

export async function loadSimpleCsv(): Promise<string> {
  return invoke<string>('load_simple_csv');
}

// ============ PRICE HISTORY API ============

export async function getPriceHistory(ingredientId: number): Promise<PriceHistory[]> {
  return invoke<PriceHistory[]>('get_price_history', { ingredientId });
}

export async function addPriceHistory(ingredientId: number, price: number, notes?: string): Promise<number> {
  return invoke<number>('add_price_history', { ingredientId, price, notes });
}

export async function getPriceStats(ingredientId: number): Promise<PriceStats> {
  return invoke<PriceStats>('get_price_stats', { ingredientId });
}

// (Email API removed)

