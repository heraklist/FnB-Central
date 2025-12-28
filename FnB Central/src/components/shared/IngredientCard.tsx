import React from 'react';
import type { Ingredient } from '../../types';

interface IngredientCardProps {
  ingredient: Ingredient;
  onEdit: (ingredient: Ingredient) => void;
  onDelete: (id: number) => void;
}

export default function IngredientCard({ ingredient, onEdit, onDelete }: IngredientCardProps) {
  return (
    <div
      className="ingredient-card card bg-surface rounded-lg shadow p-4 animate-fade-in transition-all hover:shadow-lg hover:-translate-y-1 duration-200 flex flex-col gap-2"
      tabIndex={0}
      style={{ '--card-shadow': 'var(--shadow)' } as React.CSSProperties}
    >
      <div className="flex justify-between items-center mb-1">
        <span className="font-semibold text-primary-900 text-base">{ingredient.name}</span>
        <span className="text-xs rounded bg-muted-100 text-muted-700 px-2 py-0.5">{ingredient.category}</span>
      </div>
      <div className="flex flex-wrap gap-2 text-xs text-muted-700">
        <span>Τιμή: <b>{ingredient.price.toFixed(2)} €</b></span>
        <span>Μονάδα: {ingredient.unit}</span>
        <span>Απώλεια: {ingredient.waste_percent}%</span>
        <span>Προμηθευτής: {ingredient.supplier || '-'}</span>
      </div>
      <div className="flex gap-2 mt-2 pt-2 border-t border-t-divider">
        <button className="btn-icon" onClick={() => onEdit(ingredient)} aria-label="Επεξεργασία">✏️</button>
        <button className="btn-icon" onClick={() => onDelete(ingredient.id!)} aria-label="Διαγραφή">🗑️</button>
      </div>
    </div>
  );
}
