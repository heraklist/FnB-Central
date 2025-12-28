import { ReactNode } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { ToastProvider } from '../components/Toast';

import { mockInvoke } from './setup';
// Mock Tauri invoke

export { mockInvoke };

// Wrapper with providers
interface WrapperProps {
  children: ReactNode;
}

function AllProviders({ children }: WrapperProps) {
  return (
    <ToastProvider>
      {children}
    </ToastProvider>
  );
}

// Custom render with providers
export function renderWithProviders(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { wrapper: AllProviders, ...options });
}

// Helper to setup mock responses
export function setupMockResponses(responses: Record<string, any>) {
  mockInvoke.mockImplementation((command: string, args?: any) => {
    if (Object.prototype.hasOwnProperty.call(responses, command)) {
      const response = responses[command];
      if (typeof response === 'function') {
        return Promise.resolve(response(args));
      }
      return Promise.resolve(response);
    }
    return Promise.reject(new Error(`Unknown command: ${command}`));
  });
}

// Reset mocks between tests
export function resetMocks() {
  mockInvoke.mockReset();
}

// Mock data factories
export const createMockIngredient = (overrides = {}) => ({
  id: 1,
  name: 'Test Ingredient',
  category: 'Λαχανικά',
  price: 2.5,
  unit: 'kg',
  waste_percent: 10,
  supplier: 'Test Supplier',
  notes: '',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const createMockRecipe = (overrides = {}) => ({
  id: 1,
  name: 'Test Recipe',
  category: 'Κυρίως',
  servings: 4,
  prep_time_minutes: 30,
  notes: '',
  ingredients: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const createMockEvent = (overrides = {}) => ({
  id: 1,
  name: 'Test Event',
  status: 'draft',
  guests: 50,
  pricing_mode: 'per_person',
  staff_count: 3,
  staff_hours: 8,
  transport_km: 20,
  equipment_cost: 100,
  recipes: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

export const createMockSettings = (overrides = {}) => ({
  id: 1,
  mode: 'restaurant',
  vat_rate: 24,
  labour_cost_per_hour: 15,
  overhead_monthly: 3000,
  portions_per_month: 1000,
  packaging_per_portion: 0.5,
  target_food_cost_percent: 30,
  ...overrides,
});