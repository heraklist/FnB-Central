import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, test, expect, beforeEach } from 'vitest';
import { useRecipes } from '../useRecipes';
import { mockInvoke, setupMockResponses, resetMocks, createMockRecipe } from '../../test/testUtils';

describe('useRecipes Integration', () => {
  const mockRecipes = [
    createMockRecipe({ 
      id: 1, 
      name: 'Moussaka',
      ingredients: [
        { ingredient_id: 1, quantity: 1, unit: 'kg', ingredient_name: 'Eggplant' },
        { ingredient_id: 2, quantity: 0.5, unit: 'kg', ingredient_name: 'Ground Beef' },
      ],
    }),
    createMockRecipe({ id: 2, name: 'Pastitsio' }),
  ];

  beforeEach(() => {
    resetMocks();
    setupMockResponses({
      'get_recipes': mockRecipes,
    });
  });

  test('loads recipes with ingredients on mount', async () => {
    const { result } = renderHook(() => useRecipes());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.recipes).toEqual(mockRecipes);
    expect(result.current.recipes[0].ingredients).toHaveLength(2);
  });

  test('creates recipe with ingredients', async () => {
    const newRecipe = createMockRecipe({
      id: 3,
      name: 'New Recipe',
      ingredients: [
        { ingredient_id: 1, quantity: 0.5, unit: 'kg' },
      ],
    });

    setupMockResponses({
      'get_recipes': mockRecipes,
      'create_recipe': 3,
    });

    const { result } = renderHook(() => useRecipes());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Update mock for refresh
    setupMockResponses({
      'get_recipes': [...mockRecipes, newRecipe],
      'create_recipe': 3,
    });

    await act(async () => {
      await result.current.createRecipe({
        name: 'New Recipe',
        category: 'Κυρίως',
        servings: 4,
        prep_time_minutes: 45,
        ingredients: [
          { ingredient_id: 1, quantity: 0.5, unit: 'kg' },
        ],
      });
    });

    expect(mockInvoke).toHaveBeenCalledWith('create_recipe', expect.objectContaining({
      recipe: expect.objectContaining({
        name: 'New Recipe',
        ingredients: expect.arrayContaining([
          expect.objectContaining({ ingredient_id: 1 }),
        ]),
      }),
    }));
  });

  test('duplicates recipe', async () => {
    setupMockResponses({
      'get_recipes': mockRecipes,
      'duplicate_recipe': 3,
    });

    const { result } = renderHook(() => useRecipes());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const duplicatedRecipe = createMockRecipe({
      id: 3,
      name: 'Moussaka (αντίγραφο)',
    });

    setupMockResponses({
      'get_recipes': [...mockRecipes, duplicatedRecipe],
      'duplicate_recipe': 3,
    });

    await act(async () => {
      await result.current.duplicateRecipe(1);
    });

    expect(mockInvoke).toHaveBeenCalledWith('duplicate_recipe', { recipeId: 1 });
  });

  test('scales recipe', async () => {
    const scaledRecipes = [
      { ...mockRecipes[0], servings: 8 },
      ...mockRecipes.slice(1)
    ];
    setupMockResponses({
      'scale_recipe': null,
      'get_recipes': scaledRecipes,
      'duplicate_recipe': 3,
    });

    const { result } = renderHook(() => useRecipes());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.scaleRecipe(1, 8);
    });

    expect(mockInvoke).toHaveBeenCalledWith('scale_recipe', { 
      recipeId: 1, 
      newServings: 8 
    });
  });
});
