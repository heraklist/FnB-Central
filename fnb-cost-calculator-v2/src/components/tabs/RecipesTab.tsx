import { useState } from 'react';
import { useRecipes } from '../../hooks/useRecipes';
import { useIngredients } from '../../hooks/useIngredients';
import { useSettings } from '../../hooks/useSettings';
import { useToast } from '../Toast';
import type { Recipe, RecipeIngredient } from '../../types';
import { RECIPE_CATEGORIES, UNITS } from '../../types';
import { parseFixedCosts, calculateMonthlyFixedCosts } from '../../lib/fixedCosts';

function RecipesTab() {
  const { recipes, loading, error, createRecipe, updateRecipe, deleteRecipe, refresh } = useRecipes();
  const { ingredients } = useIngredients();
  const { settings } = useSettings();
  const { showToast, showConfirm } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [scaleModal, setScaleModal] = useState<{ recipeId: number; recipeName: string; currentServings: number } | null>(null);
  const [newServings, setNewServings] = useState<number>(1);
  const [formData, setFormData] = useState<Partial<Recipe>>({
    name: '',
    category: 'Άλλο',
    servings: 1,
    prep_time_minutes: 0,
    notes: '',
    ingredients: [],
  });

  const [tempIngredient, setTempIngredient] = useState({
    ingredient_id: 0,
    quantity: 0,
    unit: 'g',
  });

  // Filter recipes
  const filteredRecipes = recipes.filter(recipe => {
    const matchesSearch = searchQuery === '' || 
      recipe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.ingredients.some(ri => 
        ri.ingredient_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    
    const matchesCategory = filterCategory === '' || recipe.category === filterCategory;
    
    return matchesSearch && matchesCategory;
  });

  // Get unique categories from recipes
  const categories = [...new Set(recipes.map(r => r.category))].sort();

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'Άλλο',
      servings: 1,
      prep_time_minutes: 0,
      notes: '',
      ingredients: [],
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (recipe: Recipe) => {
    setFormData({
      id: recipe.id,
      name: recipe.name,
      category: recipe.category,
      servings: recipe.servings,
      prep_time_minutes: recipe.prep_time_minutes,
      notes: recipe.notes || '',
      ingredients: recipe.ingredients.map(ri => ({
        ...ri,
        ingredient_name: ri.ingredient_name || ingredients.find(i => i.id === ri.ingredient_id)?.name,
      })),
    });
    setEditingId(recipe.id!);
    setShowForm(true);
  };

  const handleAddIngredient = () => {
    if (tempIngredient.ingredient_id === 0 || tempIngredient.quantity <= 0) {
      alert('Επιλέξτε υλικό και ποσότητα');
      return;
    }
    
    const ing = ingredients.find(i => i.id === tempIngredient.ingredient_id);
    const newIngredient: RecipeIngredient = {
      ingredient_id: tempIngredient.ingredient_id,
      ingredient_name: ing?.name,
      quantity: tempIngredient.quantity,
      unit: tempIngredient.unit,
    };
    
    setFormData({
      ...formData,
      ingredients: [...(formData.ingredients || []), newIngredient],
    });
    
    setTempIngredient({ ingredient_id: 0, quantity: 0, unit: 'g' });
  };

  const handleRemoveIngredient = (index: number) => {
    const newIngredients = [...(formData.ingredients || [])];
    newIngredients.splice(index, 1);
    setFormData({ ...formData, ingredients: newIngredients });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ingredients || formData.ingredients.length === 0) {
      showToast('Προσθέστε τουλάχιστον ένα υλικό', 'warning');
      return;
    }
    try {
      if (editingId) {
        await updateRecipe({ ...formData, id: editingId } as Recipe);
        showToast('Η συνταγή ενημερώθηκε', 'success');
      } else {
        await createRecipe(formData as Recipe);
        showToast('Η συνταγή δημιουργήθηκε', 'success');
      }
      resetForm();
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    showConfirm('Διαγραφή συνταγής;', async () => {
      try {
        await deleteRecipe(id);
        showToast('Η συνταγή διαγράφηκε', 'success');
      } catch (err) {
        showToast(`Σφάλμα: ${err}`, 'error');
      }
    });
  };

  const handleDuplicate = async (id: number) => {
    try {
      const { duplicateRecipe } = await import('../../lib/tauri');
      await duplicateRecipe(id);
      refresh();
      showToast('Η συνταγή αντιγράφηκε', 'success');
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    }
  };

  const handleScale = async () => {
    if (!scaleModal) return;
    try {
      const { scaleRecipe } = await import('../../lib/tauri');
      await scaleRecipe(scaleModal.recipeId, newServings);
      refresh();
      setScaleModal(null);
      showToast(`Η συνταγή κλιμακώθηκε σε ${newServings} μερίδες`, 'success');
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    }
  };

  const openScaleModal = (recipe: Recipe) => {
    setScaleModal({
      recipeId: recipe.id!,
      recipeName: recipe.name,
      currentServings: recipe.servings,
    });
    setNewServings(recipe.servings);
  };

  // Calculate food cost (same for all modes)
  const calculateFoodCost = (recipe: Recipe): number => {
    let foodCost = 0;
    for (const ri of recipe.ingredients) {
      const ing = ingredients.find(i => i.id === ri.ingredient_id);
      if (ing) {
        let quantity = ri.quantity;
        if (ing.unit === 'kg' && ri.unit === 'g') quantity = ri.quantity / 1000;
        else if (ing.unit === 'g' && ri.unit === 'kg') quantity = ri.quantity * 1000;
        else if (ing.unit === 'L' && ri.unit === 'ml') quantity = ri.quantity / 1000;
        else if (ing.unit === 'ml' && ri.unit === 'L') quantity = ri.quantity * 1000;
        foodCost += quantity * ing.price * (1 + ing.waste_percent / 100);
      }
    }
    return foodCost;
  };

  // Mode-specific cost calculations
  // Helper function to get monthly fixed costs
  const getMonthlyFixedCosts = () => {
    if (!settings || !settings.fixed_costs_json) return 0;
    const fixedCosts = parseFixedCosts(settings.fixed_costs_json);
    return calculateMonthlyFixedCosts(fixedCosts);
  };

  const calculateCosts = (recipe: Recipe) => {
    if (!settings) return null;
    
    // DIVISION BY ZERO GUARDS
    if (recipe.servings <= 0) {
      console.warn('Recipe servings must be > 0');
      return null;
    }
    
    if (settings.mode === 'restaurant' && settings.portions_per_month <= 0) {
      console.warn('portions_per_month must be > 0 in restaurant mode');
      return null;
    }
    
    const foodCost = calculateFoodCost(recipe);
    const foodCostPerServing = foodCost / recipe.servings;
    const mode = settings.mode;

    if (mode === 'restaurant') {
      const labourCost = (settings.labour_cost_per_hour * recipe.prep_time_minutes) / 60;
      const monthlyFixed = getMonthlyFixedCosts();
      const totalMonthlyOverhead = settings.overhead_monthly + monthlyFixed;
      const overheadPerServing = totalMonthlyOverhead / settings.portions_per_month;
      const overheadCost = overheadPerServing * recipe.servings;
      const packagingCost = settings.packaging_per_portion * recipe.servings;
      const totalCost = foodCost + labourCost + overheadCost + packagingCost;
      const costPerServing = totalCost / recipe.servings;
      const suggestedPrice = costPerServing / (settings.target_food_cost_percent / 100);
      const priceWithVat = suggestedPrice * (1 + settings.vat_rate / 100);
      
      return {
        mode: 'restaurant' as const,
        foodCost,
        foodCostPerServing,
        labourCost,
        overheadCost,
        packagingCost,
        totalCost,
        costPerServing,
        suggestedPrice,
        priceWithVat,
        monthlyFixed, // Include for reference
      };
    }
    
    if (mode === 'catering') {
      const monthlyFixed = getMonthlyFixedCosts();
      const disposablesCost = settings.disposables_per_person * recipe.servings;
      const totalCost = foodCost + disposablesCost;
      const costPerServing = totalCost / recipe.servings;
      const suggestedPrice = costPerServing * (1 + settings.catering_markup_percent / 100);
      const priceWithVat = suggestedPrice * (1 + settings.vat_rate / 100);
      
      return {
        mode: 'catering' as const,
        foodCost,
        foodCostPerServing,
        disposablesCost,
        totalCost,
        costPerServing,
        suggestedPrice,
        priceWithVat,
        staffHourlyRate: settings.staff_hourly_rate,
        transportPerKm: settings.transport_cost_per_km,
        monthlyFixed,
      };
    }
    
    if (mode === 'private_chef') {
      const monthlyFixed = getMonthlyFixedCosts();
      const prepTimeHours = recipe.prep_time_minutes / 60;
      const chefCostForRecipe = prepTimeHours * settings.chef_fee_per_hour;
      const foodWithMarkup = foodCost * (1 + settings.food_markup_percent / 100);
      const totalCost = foodWithMarkup + chefCostForRecipe;
      const costPerServing = totalCost / recipe.servings;
      const priceWithVat = costPerServing * (1 + settings.vat_rate / 100);
      
      return {
        mode: 'private_chef' as const,
        foodCost,
        foodCostPerServing,
        foodWithMarkup,
        chefCostForRecipe,
        prepTimeHours,
        totalCost,
        costPerServing,
        priceWithVat,
        chefFeePerHour: settings.chef_fee_per_hour,
        assistantFeePerHour: settings.assistant_fee_per_hour,
        monthlyFixed,
      };
    }
    
    return null;
  };

  // Render cost breakdown based on mode
  const renderCostBreakdown = (recipe: Recipe) => {
    const costs = calculateCosts(recipe);
    if (!costs || !settings) return null;

    if (costs.mode === 'restaurant') {
      return (
        <>
          <div className="cost-summary">
            <div className="cost-item"><span>Food Cost:</span><span>{costs.foodCost.toFixed(2)} €</span></div>
            <div className="cost-item"><span>Εργασία:</span><span>{costs.labourCost.toFixed(2)} €</span></div>
            <div className="cost-item"><span>Overheads:</span><span>{costs.overheadCost.toFixed(2)} €</span></div>
            <div className="cost-item"><span>Packaging:</span><span>{costs.packagingCost.toFixed(2)} €</span></div>
            <div className="cost-item total"><span>Σύνολο:</span><span>{costs.totalCost.toFixed(2)} €</span></div>
            <div className="cost-item highlight"><span>Ανά μερίδα:</span><span>{costs.costPerServing.toFixed(2)} €</span></div>
          </div>
          <div className="pricing-box">
            <div className="suggested-price">
              <span>Προτεινόμενη ({settings.target_food_cost_percent}% FC)</span>
              <span className="price">{costs.suggestedPrice.toFixed(2)} €</span>
            </div>
            <div className="final-price">
              <span>Με ΦΠΑ {settings.vat_rate}%</span>
              <span className="price-vat">{costs.priceWithVat.toFixed(2)} €</span>
            </div>
          </div>
        </>
      );
    }

    if (costs.mode === 'catering') {
      return (
        <>
          <div className="cost-summary catering">
            <div className="cost-item"><span>Food Cost:</span><span>{costs.foodCost.toFixed(2)} €</span></div>
            <div className="cost-item"><span>Αναλώσιμα:</span><span>{costs.disposablesCost.toFixed(2)} €</span></div>
            <div className="cost-item total"><span>Κόστος:</span><span>{costs.totalCost.toFixed(2)} €</span></div>
            <div className="cost-item highlight"><span>Ανά άτομο:</span><span>{costs.costPerServing.toFixed(2)} €</span></div>
          </div>
          <div className="pricing-box catering">
            <div className="suggested-price">
              <span>+{settings.catering_markup_percent}% markup</span>
              <span className="price">{costs.suggestedPrice.toFixed(2)} €</span>
            </div>
            <div className="final-price">
              <span>Με ΦΠΑ</span>
              <span className="price-vat">{costs.priceWithVat.toFixed(2)} €</span>
            </div>
          </div>
          <div className="mode-info">
            <small>💡 Staff & Transport υπολογίζονται στα Events</small>
          </div>
        </>
      );
    }

    if (costs.mode === 'private_chef') {
      return (
        <>
          <div className="cost-summary private-chef">
            <div className="cost-item"><span>Food Cost:</span><span>{costs.foodCost.toFixed(2)} €</span></div>
            <div className="cost-item"><span>+{settings.food_markup_percent}% markup:</span><span>{costs.foodWithMarkup.toFixed(2)} €</span></div>
            <div className="cost-item"><span>Chef ({costs.prepTimeHours.toFixed(1)}h):</span><span>{costs.chefCostForRecipe.toFixed(2)} €</span></div>
            <div className="cost-item total"><span>Σύνολο:</span><span>{costs.totalCost.toFixed(2)} €</span></div>
            <div className="cost-item highlight"><span>Ανά άτομο:</span><span>{costs.costPerServing.toFixed(2)} €</span></div>
          </div>
          <div className="pricing-box private-chef">
            <div className="final-price full">
              <span>Με ΦΠΑ {settings.vat_rate}%</span>
              <span className="price-vat">{costs.priceWithVat.toFixed(2)} €/άτομο</span>
            </div>
          </div>
          <div className="mode-info">
            <small>💡 Επιπλέον ώρες & assistants στα Events</small>
          </div>
        </>
      );
    }

    return null;
  };

  return (
    <>
      <div className="toolbar">
        <button onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? '✕ Κλείσιμο' : '+ Νέα Συνταγή'}
        </button>
        <button className="secondary" onClick={refresh}>🔄</button>
      </div>

      {/* Search & Filter Bar */}
      <div className="search-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Αναζήτηση συνταγής ή υλικού..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button className="clear-search" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>
        <select 
          value={filterCategory} 
          onChange={(e) => setFilterCategory(e.target.value)}
          className="filter-select"
        >
          <option value="">Όλες οι κατηγορίες</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <span className="results-count">
          {filteredRecipes.length} / {recipes.length}
        </span>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="form">
          <h3 className="form-title">{editingId ? '✏️ Επεξεργασία Συνταγής' : '➕ Νέα Συνταγή'}</h3>
          
          <div className="form-row">
            <div className="form-group" style={{ flex: 2 }}>
              <label>Όνομα Συνταγής:</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Κατηγορία:</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                {RECIPE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Μερίδες:</label>
              <input
                type="number"
                min="1"
                value={formData.servings}
                onChange={(e) => setFormData({ ...formData, servings: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div className="form-group">
              <label>Χρόνος (λεπτά):</label>
              <input
                type="number"
                min="0"
                value={formData.prep_time_minutes}
                onChange={(e) => setFormData({ ...formData, prep_time_minutes: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Σημειώσεις:</label>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
            />
          </div>

          <div className="ingredients-section">
            <h3>Υλικά Συνταγής</h3>
            
            <div className="add-ingredient-row">
              <select
                value={tempIngredient.ingredient_id}
                onChange={(e) => setTempIngredient({ ...tempIngredient, ingredient_id: parseInt(e.target.value) })}
              >
                <option value={0}>-- Επιλέξτε υλικό --</option>
                {ingredients.map((ing) => (
                  <option key={ing.id} value={ing.id}>{ing.name} ({ing.price.toFixed(2)}€/{ing.unit})</option>
                ))}
              </select>
              <input
                type="number"
                step="0.001"
                min="0"
                placeholder="Ποσότητα"
                value={tempIngredient.quantity || ''}
                onChange={(e) => setTempIngredient({ ...tempIngredient, quantity: parseFloat(e.target.value) || 0 })}
              />
              <select
                value={tempIngredient.unit}
                onChange={(e) => setTempIngredient({ ...tempIngredient, unit: e.target.value })}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
              <button type="button" onClick={handleAddIngredient}>➕</button>
            </div>

            {formData.ingredients && formData.ingredients.length > 0 && (
              <ul className="ingredient-list">
                {formData.ingredients.map((ri, index) => (
                  <li key={index}>
                    <span>{ri.ingredient_name} - {ri.quantity} {ri.unit}</span>
                    <button type="button" onClick={() => handleRemoveIngredient(index)}>✕</button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="form-actions">
            <button type="submit">{editingId ? '💾 Ενημέρωση' : '💾 Αποθήκευση'}</button>
            {editingId && (
              <button type="button" className="secondary" onClick={resetForm}>Ακύρωση</button>
            )}
          </div>
        </form>
      )}

      {loading && <p className="loading">Φόρτωση...</p>}
      {error && <p className="error">Σφάλμα: {error}</p>}

      <div className="recipes-grid">
        {filteredRecipes.map((recipe) => (
          <div key={recipe.id} className={`recipe-card card mode-${settings?.mode || 'restaurant'}`}>
            <div className="recipe-header">
              <h3>{recipe.name}</h3>
              <span className="category-badge">{recipe.category}</span>
            </div>
            <div className="recipe-meta">
              <span>🍽️ {recipe.servings} μερίδες</span>
              <span>⏱️ {recipe.prep_time_minutes} λεπτά</span>
            </div>
            <div className="recipe-ingredients">
              <strong>Υλικά:</strong>
              <ul>
                {recipe.ingredients.slice(0, 4).map((ri, idx) => (
                  <li key={idx}>{ri.ingredient_name} - {ri.quantity} {ri.unit}</li>
                ))}
                {recipe.ingredients.length > 4 && <li className="more">+{recipe.ingredients.length - 4} ακόμα...</li>}
              </ul>
            </div>
            
            {renderCostBreakdown(recipe)}

            <div className="card-actions">
               <button className="btn-icon scale" onClick={() => openScaleModal(recipe)} title="Κλιμάκωση">⚖️</button>
               <button className="btn-icon copy" onClick={() => handleDuplicate(recipe.id!)} title="Αντιγραφή">📋</button>
               <button className="btn-secondary" onClick={() => handleEdit(recipe)}>✏️ Επεξεργασία</button>
               <button className="btn-danger" onClick={() => handleDelete(recipe.id!)}>🗑️</button>
            </div>
          </div>
        ))}
        {filteredRecipes.length === 0 && !loading && (
          <p className="empty-state">{searchQuery || filterCategory ? 'Δεν βρέθηκαν συνταγές' : 'Δημιουργήστε την πρώτη συνταγή!'}</p>
        )}
      </div>

      {/* Scale Modal */}
      {scaleModal && (
        <div className="modal-overlay" onClick={() => setScaleModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>⚖️ Κλιμάκωση Συνταγής</h3>
            <p className="modal-subtitle">{scaleModal.recipeName}</p>
            
            <div className="scale-info">
              <span>Τρέχουσες μερίδες: <strong>{scaleModal.currentServings}</strong></span>
            </div>
            
            <div className="form-group">
              <label>Νέες μερίδες:</label>
              <input 
                type="number" 
                min="1" 
                value={newServings} 
                onChange={(e) => setNewServings(parseInt(e.target.value) || 1)}
                autoFocus
              />
            </div>
            
            {newServings !== scaleModal.currentServings && (
              <div className="scale-preview">
                <span>Συντελεστής: </span>
                <strong>{(newServings / scaleModal.currentServings).toFixed(2)}x</strong>
                <p className="scale-note">Οι ποσότητες υλικών θα {newServings > scaleModal.currentServings ? 'αυξηθούν' : 'μειωθούν'}</p>
              </div>
            )}
            
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setScaleModal(null)}>Ακύρωση</button>
              <button className="btn-primary" onClick={handleScale} disabled={newServings === scaleModal.currentServings}>
                ⚖️ Εφαρμογή
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default RecipesTab;
