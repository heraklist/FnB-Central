import { useState, useEffect, useCallback } from 'react';
import type { Ingredient } from '../types';
import * as api from '../lib/tauri';

export function useIngredients() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIngredients = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getIngredients();
      setIngredients(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIngredients();
  }, [fetchIngredients]);

  const createIngredient = async (ingredient: Ingredient): Promise<number> => {
    const id = await api.createIngredient(ingredient);
    await fetchIngredients();
    return id;
  };

  const updateIngredient = async (ingredient: Ingredient): Promise<void> => {
    await api.updateIngredient(ingredient);
    await fetchIngredients();
  };

  const deleteIngredient = async (id: number): Promise<void> => {
    await api.deleteIngredient(id);
    await fetchIngredients();
  };

  const searchIngredients = async (query: string): Promise<void> => {
    if (!query.trim()) {
      await fetchIngredients();
      return;
    }
    try {
      setLoading(true);
      const data = await api.searchIngredients(query);
      setIngredients(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return {
    ingredients,
    loading,
    error,
    refresh: fetchIngredients,
    createIngredient,
    updateIngredient,
    deleteIngredient,
    searchIngredients,
  };
}
