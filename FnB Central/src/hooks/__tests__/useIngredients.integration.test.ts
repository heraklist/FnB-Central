import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, test, expect, beforeEach } from 'vitest';
import { useIngredients } from '../useIngredients';
import { mockInvoke, setupMockResponses, resetMocks, createMockIngredient } from '../../test/testUtils';

describe('useIngredients Integration', () => {
  const mockIngredients = [
    createMockIngredient({ id: 1, name: 'Tomatoes', price: 2.5 }),
    createMockIngredient({ id: 2, name: 'Onions', price: 1.5 }),
    createMockIngredient({ id: 3, name: 'Garlic', price: 5.0 }),
  ];

  beforeEach(() => {
    resetMocks();
    setupMockResponses({
      'get_ingredients': mockIngredients,
    });
  });

  test('loads ingredients on mount', async () => {
    const { result } = renderHook(() => useIngredients());

    // Initially loading
    expect(result.current.loading).toBe(true);
    expect(result.current.ingredients).toEqual([]);

    // Wait for data
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Check loaded data
    expect(result.current.ingredients).toEqual(mockIngredients);
    expect(mockInvoke).toHaveBeenCalledWith('get_ingredients');
  });

  test('creates ingredient and refreshes list', async () => {
    const newIngredient = createMockIngredient({ id: 4, name: 'Pepper' });
    
    setupMockResponses({
      'get_ingredients': mockIngredients,
      'create_ingredient': 4,
    });

    const { result } = renderHook(() => useIngredients());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Update mock to return new list after create
    setupMockResponses({
      'get_ingredients': [...mockIngredients, newIngredient],
      'create_ingredient': 4,
    });

    // Create ingredient
    await act(async () => {
      await result.current.createIngredient({
        name: 'Pepper',
        category: 'Λαχανικά',
        price: 3.0,
        unit: 'kg',
        waste_percent: 5,
      });
    });

    // Verify create was called
    expect(mockInvoke).toHaveBeenCalledWith('create_ingredient', expect.objectContaining({
      ingredient: expect.objectContaining({ name: 'Pepper' }),
    }));

    // Wait for refresh
    await waitFor(() => {
      expect(result.current.ingredients).toHaveLength(4);
    });
  });

  test('updates ingredient and refreshes list', async () => {
    const updatedIngredient = { ...mockIngredients[0], price: 3.0 };
    
    setupMockResponses({
      'get_ingredients': mockIngredients,
      'update_ingredient': null,
      'delete_ingredient': null,
    });

    const { result } = renderHook(() => useIngredients());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Update mock for refresh
    setupMockResponses({
      'update_ingredient': null,
      'get_ingredients': [updatedIngredient, ...mockIngredients.slice(1)],
      'delete_ingredient': null,
    });

    // Update ingredient
    await act(async () => {
      await result.current.updateIngredient(updatedIngredient);
    });

    // Verify update was called
    expect(mockInvoke).toHaveBeenCalledWith('update_ingredient', {
      ingredient: updatedIngredient,
    });
  });

  test('deletes ingredient and refreshes list', async () => {
    setupMockResponses({
      'get_ingredients': mockIngredients,
      'update_ingredient': null,
      'delete_ingredient': null,
    });

    const { result } = renderHook(() => useIngredients());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Update mock for refresh (without deleted item)
    setupMockResponses({
      'get_ingredients': mockIngredients.slice(1),
      'update_ingredient': null,
      'delete_ingredient': null,
    });

    // Delete ingredient
    await act(async () => {
      await result.current.deleteIngredient(1);
    });

    // Verify delete was called
    expect(mockInvoke).toHaveBeenCalledWith('delete_ingredient', { id: 1 });

    // Wait for refresh
    await waitFor(() => {
      expect(result.current.ingredients).toHaveLength(2);
    });
  });

  test('handles error on load', async () => {
    setupMockResponses({});
    mockInvoke.mockRejectedValueOnce(new Error('Database error'));

    const { result } = renderHook(() => useIngredients());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Database error');
    expect(result.current.ingredients).toEqual([]);
  });

  test('refresh function reloads data', async () => {
    setupMockResponses({
      'get_ingredients': mockIngredients,
    });

    const { result } = renderHook(() => useIngredients());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Clear call count
    mockInvoke.mockClear();

    // Refresh
    await act(async () => {
      await result.current.refresh();
    });

    // Verify reload was called
    expect(mockInvoke).toHaveBeenCalledWith('get_ingredients');
  });
});
