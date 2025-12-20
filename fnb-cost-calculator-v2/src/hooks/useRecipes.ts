import { useState, useEffect, useCallback } from 'react';
import type { Recipe } from '../types';
import * as api from '../lib/tauri';

export function useRecipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecipes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getRecipes();
      setRecipes(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  const createRecipe = async (recipe: Recipe): Promise<number> => {
    const id = await api.createRecipe(recipe);
    await fetchRecipes();
    return id;
  };

  const updateRecipe = async (recipe: Recipe): Promise<void> => {
    await api.updateRecipe(recipe);
    await fetchRecipes();
  };

  const deleteRecipe = async (id: number): Promise<void> => {
    await api.deleteRecipe(id);
    await fetchRecipes();
  };

  return {
    recipes,
    loading,
    error,
    refresh: fetchRecipes,
    createRecipe,
    updateRecipe,
    deleteRecipe,
  };
}
