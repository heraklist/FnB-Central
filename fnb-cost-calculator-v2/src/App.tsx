import { useState, useEffect } from 'react';
import { useIngredients } from './hooks/useIngredients';
import { useRecipes } from './hooks/useRecipes';
import { useSettings } from './hooks/useSettings';
import { useEvents } from './hooks/useEvents';
import type { Ingredient, Recipe, RecipeIngredient, Settings, FixedCost, Event, EventRecipe, EventStatus, PriceHistory, PriceStats } from './types';
import { INGREDIENT_CATEGORIES, UNITS, RECIPE_CATEGORIES, MODE_LABELS, FIXED_COST_CATEGORIES, EVENT_STATUS_LABELS, EVENT_STATUSES, EVENT_PRICING_MODES } from './types';
import { parseFixedCosts, stringifyFixedCosts, calculateMonthlyFixedCosts, generateId } from './lib/fixedCosts';
import { ToastProvider, useToast } from './components/Toast';
import './App.css';

type Tab = 'recipes' | 'events' | 'ingredients' | 'reports' | 'settings';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('recipes');
  const { ingredients } = useIngredients();
  const { recipes } = useRecipes();
  const { settings } = useSettings();
  const { events } = useEvents();

  const currentMode = settings?.mode || 'restaurant';

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <span className="logo">🍳</span>
          <h1>FnB Cost</h1>
        </div>
        
        {/* Mode Indicator - now reactive to settings */}
        <div className={`mode-indicator mode-${currentMode}`}>
          <span className="mode-label">MODE:</span>
          <span className="mode-value">{MODE_LABELS[currentMode]}</span>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'recipes' ? 'active' : ''}`}
            onClick={() => setActiveTab('recipes')}
          >
            <span className="nav-icon">📖</span>
            <span className="nav-label">Συνταγές</span>
            <span className="nav-badge">{recipes.length}</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'events' ? 'active' : ''}`}
            onClick={() => setActiveTab('events')}
          >
            <span className="nav-icon">🎪</span>
            <span className="nav-label">Events</span>
            <span className="nav-badge">{events.length}</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'ingredients' ? 'active' : ''}`}
            onClick={() => setActiveTab('ingredients')}
          >
            <span className="nav-icon">📦</span>
            <span className="nav-label">Υλικά</span>
            <span className="nav-badge">{ingredients.length}</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <span className="nav-icon">📊</span>
            <span className="nav-label">Αναφορές</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <span className="nav-icon">⚙️</span>
            <span className="nav-label">Ρυθμίσεις</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="app-version">v1.2.0</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="content-header">
          <h2>
            {activeTab === 'recipes' && '📖 Συνταγές'}
            {activeTab === 'events' && '🎪 Events'}
            {activeTab === 'ingredients' && '📦 Υλικά'}
            {activeTab === 'reports' && '📊 Αναφορές'}
            {activeTab === 'settings' && '⚙️ Ρυθμίσεις'}
          </h2>
        </header>

        <div className="content-body">
          {activeTab === 'ingredients' && <IngredientsTab />}
          {activeTab === 'events' && <EventsTab />}
          {activeTab === 'reports' && <ReportsTab />}
          {activeTab === 'recipes' && <RecipesTab />}
          {activeTab === 'settings' && <SettingsTab />}
        </div>
      </main>
    </div>
  );
}

// ============ INGREDIENTS TAB ============
// ============ INGREDIENTS TAB ============
function IngredientsTab() {
  const { ingredients, loading, error, createIngredient, updateIngredient, deleteIngredient, refresh } = useIngredients();
  const { showToast, showConfirm } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [formData, setFormData] = useState<Partial<Ingredient>>({
    name: '',
    category: 'Άλλα',
    unit: 'kg',
    price: 0,
    waste_percent: 0,
    supplier: '',
    notes: '',
  });

  // Price History Modal States
  const [priceHistoryModal, setPriceHistoryModal] = useState<Ingredient | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistory[]>([]);
  const [priceStats, setPriceStats] = useState<PriceStats | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Filter ingredients
  const filteredIngredients = ingredients.filter(ing => {
    const matchesSearch = searchQuery === '' || 
      ing.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ing.supplier && ing.supplier.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = filterCategory === '' || ing.category === filterCategory;
    
    return matchesSearch && matchesCategory;
  });

  // Get unique categories from ingredients
  const categories = [...new Set(ingredients.map(ing => ing.category))].sort();

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'Άλλα',
      unit: 'kg',
      price: 0,
      waste_percent: 0,
      supplier: '',
      notes: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (ingredient: Ingredient) => {
    setFormData({
      id: ingredient.id,
      name: ingredient.name,
      category: ingredient.category,
      unit: ingredient.unit,
      price: ingredient.price,
      waste_percent: ingredient.waste_percent,
      supplier: ingredient.supplier || '',
      notes: ingredient.notes || '',
    });
    setEditingId(ingredient.id!);
    setShowForm(true);
  };

  const openPriceHistory = async (ingredient: Ingredient) => {
    setPriceHistoryModal(ingredient);
    setLoadingHistory(true);
    
    try {
      const { getPriceHistory, getPriceStats } = await import('./lib/tauri');
      const [history, stats] = await Promise.all([
        getPriceHistory(ingredient.id!),
        getPriceStats(ingredient.id!)
      ]);
      setPriceHistory(history);
      setPriceStats(stats);
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateIngredient({ ...formData, id: editingId } as Ingredient);
        showToast('Το υλικό ενημερώθηκε', 'success');
      } else {
        await createIngredient(formData as Ingredient);
        showToast('Το υλικό δημιουργήθηκε', 'success');
      }
      resetForm();
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    showConfirm('Διαγραφή υλικού;', async () => {
      try {
        await deleteIngredient(id);
        showToast('Το υλικό διαγράφηκε', 'success');
      } catch (err) {
        showToast(`Σφάλμα: ${err}`, 'error');
      }
    });
  };

  return (
    <>
      <div className="toolbar">
        <button onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? '✕ Κλείσιμο' : '+ Νέο Υλικό'}
        </button>
        <button className="secondary" onClick={refresh}>🔄</button>
      </div>

      {/* Search & Filter Bar */}
      <div className="search-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Αναζήτηση υλικού ή προμηθευτή..."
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
          {filteredIngredients.length} / {ingredients.length}
        </span>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="form">
          <h3 className="form-title">{editingId ? '✏️ Επεξεργασία Υλικού' : '➕ Νέο Υλικό'}</h3>
          
          <div className="form-row">
            <div className="form-group" style={{ flex: 2 }}>
              <label>Όνομα:</label>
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
                {INGREDIENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Τιμή (€):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div className="form-group">
              <label>Μονάδα:</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Απώλεια %:</label>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={formData.waste_percent}
                onChange={(e) => setFormData({ ...formData, waste_percent: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Προμηθευτής:</label>
              <input
                type="text"
                value={formData.supplier || ''}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ flex: 2 }}>
              <label>Σημειώσεις:</label>
              <input
                type="text"
                value={formData.notes || ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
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

      <table>
        <thead>
          <tr>
            <th>Όνομα</th>
            <th>Κατηγορία</th>
            <th>Τιμή</th>
            <th>Μονάδα</th>
            <th>Απώλεια</th>
            <th>Προμηθευτής</th>
            <th>Ενέργειες</th>
          </tr>
        </thead>
        <tbody>
          {filteredIngredients.map((ing) => (
            <tr key={ing.id}>
              <td>{ing.name}</td>
              <td>{ing.category}</td>
              <td>{ing.price.toFixed(2)} €</td>
              <td>{ing.unit}</td>
              <td>{ing.waste_percent}%</td>
              <td>{ing.supplier || '-'}</td>
              <td>
                <div className="action-buttons">
                  <button className="btn-icon history" onClick={() => openPriceHistory(ing)} title="Ιστορικό Τιμών">📈</button>
                  <button className="btn-icon edit" onClick={() => handleEdit(ing)}>✏️</button>
                  <button className="btn-icon delete" onClick={() => handleDelete(ing.id!)}>🗑️</button>
                </div>
              </td>
            </tr>
          ))}
          {filteredIngredients.length === 0 && !loading && (
            <tr>
              <td colSpan={7}>
                {searchQuery || filterCategory 
                  ? 'Δεν βρέθηκαν υλικά με αυτά τα κριτήρια' 
                  : 'Δεν υπάρχουν υλικά. Προσθέστε το πρώτο!'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Price History Modal */}
      {priceHistoryModal && (
        <div className="modal-overlay" onClick={() => setPriceHistoryModal(null)}>
          <div className="modal price-history-modal" onClick={(e) => e.stopPropagation()}>
            <h3>📈 Ιστορικό Τιμών</h3>
            <p className="modal-subtitle">{priceHistoryModal.name}</p>
            
            {loadingHistory ? (
              <div className="loading">Φόρτωση...</div>
            ) : (
              <>
                {/* Stats */}
                {priceStats && priceStats.record_count > 0 && (
                  <div className="price-stats-grid">
                    <div className="price-stat">
                      <span className="stat-label">Τρέχουσα</span>
                      <span className="stat-value current">{priceStats.current_price.toFixed(2)} €</span>
                      {priceStats.previous_price && (
                        <span className={`stat-change ${priceStats.current_price > priceStats.previous_price ? 'up' : 'down'}`}>
                          {priceStats.current_price > priceStats.previous_price ? '▲' : '▼'}
                          {Math.abs(((priceStats.current_price - priceStats.previous_price) / priceStats.previous_price) * 100).toFixed(1)}%
                        </span>
                      )}
                    </div>
                    <div className="price-stat">
                      <span className="stat-label">Ελάχιστη</span>
                      <span className="stat-value min">{priceStats.min_price.toFixed(2)} €</span>
                    </div>
                    <div className="price-stat">
                      <span className="stat-label">Μέγιστη</span>
                      <span className="stat-value max">{priceStats.max_price.toFixed(2)} €</span>
                    </div>
                    <div className="price-stat">
                      <span className="stat-label">Μέση</span>
                      <span className="stat-value avg">{priceStats.avg_price.toFixed(2)} €</span>
                    </div>
                  </div>
                )}
                
                {/* History List */}
                {priceHistory.length > 0 ? (
                  <div className="price-history-list">
                    <div className="history-header">
                      <span>Ημερομηνία</span>
                      <span>Τιμή</span>
                      <span>Σημείωση</span>
                    </div>
                    {priceHistory.map((record) => (
                      <div key={record.id} className="history-row">
                        <span className="history-date">
                          {record.recorded_at ? new Date(record.recorded_at).toLocaleDateString('el-GR') : '-'}
                        </span>
                        <span className="history-price">{record.price.toFixed(2)} €</span>
                        <span className="history-notes">{record.notes || '-'}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-history">
                    <p>Δεν υπάρχει ιστορικό τιμών</p>
                    <p className="hint">Οι τιμές καταγράφονται αυτόματα όταν ενημερώνεις το υλικό</p>
                  </div>
                )}
              </>
            )}
            
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setPriceHistoryModal(null)}>
                Κλείσιμο
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ============ RECIPES TAB ============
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
      const { duplicateRecipe } = await import('./lib/tauri');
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
      const { scaleRecipe } = await import('./lib/tauri');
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

// ============ EVENTS TAB ============
function EventsTab() {
  const { events, loading, error, createEvent, updateEvent, deleteEvent, refresh, updateStatus } = useEvents();
  const { recipes } = useRecipes();
  const { ingredients } = useIngredients();
  const { settings } = useSettings();
  const { showToast, showConfirm } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<EventStatus | ''>('');
  const [formData, setFormData] = useState<Partial<Event>>({
    name: '',
    client_name: '',
    client_email: '',
    client_phone: '',
    event_date: '',
    event_location: '',
    guests: 10,
    pricing_mode: 'per_person',
    staff_count: 0,
    staff_hours: 0,
    include_staff_in_price: true,
    transport_km: 0,
    equipment_cost: 0,
    equipment_notes: '',
    notes: '',
    status: 'draft',
    recipes: [],
  });

  const [tempRecipe, setTempRecipe] = useState<{ recipe_id: number; servings: number; price_override?: number | null }>({
    recipe_id: 0,
    servings: 1,
    price_override: null,
  });

  // Calendar states
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Calendar helpers
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay(); // 0 = Sunday
    
    return { daysInMonth, startingDay, year, month };
  };

  const getEventsForDate = (date: string) => {
    return events.filter(e => e.event_date === date);
  };

  const formatDateKey = (year: number, month: number, day: number) => {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  const monthNames = [
    'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος',
    'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος',
    'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'
  ];

  const dayNames = ['Κυρ', 'Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ'];

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setCurrentMonth(new Date());
  };

  const resetForm = () => {
    setFormData({
      name: '',
      client_name: '',
      client_email: '',
      client_phone: '',
      event_date: '',
      event_location: '',
      guests: 10,
      pricing_mode: 'per_person',
      staff_count: 0,
      staff_hours: 0,
      include_staff_in_price: true,
      transport_km: 0,
      equipment_cost: 0,
      equipment_notes: '',
      notes: '',
      status: 'draft',
      recipes: [],
    });
    setEditingId(null);
    setShowForm(false);
    setTempRecipe({ recipe_id: 0, servings: 1, price_override: null });
  };

  const handleEdit = (event: Event) => {
    setFormData({
      ...event,
      client_name: event.client_name || '',
      client_email: event.client_email || '',
      client_phone: event.client_phone || '',
      event_date: event.event_date || '',
      event_location: event.event_location || '',
      equipment_notes: event.equipment_notes || '',
      notes: event.notes || '',
      recipes: event.recipes,
    });
    setEditingId(event.id!);
    setShowForm(true);
  };

  const addRecipeToEvent = () => {
    if (!tempRecipe.recipe_id || tempRecipe.servings <= 0) {
      showToast('Επιλέξτε συνταγή και μερίδες', 'warning');
      return;
    }

    const recipe = recipes.find(r => r.id === tempRecipe.recipe_id);
    if (!recipe) {
      showToast('Η συνταγή δεν βρέθηκε', 'error');
      return;
    }

    const entry: EventRecipe = {
      recipe_id: tempRecipe.recipe_id,
      recipe_name: recipe.name,
      servings: tempRecipe.servings,
      price_override: tempRecipe.price_override || null,
    };

    setFormData({
      ...formData,
      recipes: [...(formData.recipes || []), entry],
    });
    setTempRecipe({ recipe_id: 0, servings: 1, price_override: null });
  };

  const removeRecipeFromEvent = (index: number) => {
    const newRecipes = [...(formData.recipes || [])];
    newRecipes.splice(index, 1);
    setFormData({ ...formData, recipes: newRecipes });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || formData.name.trim() === '') {
      showToast('Συμπληρώστε το όνομα του event', 'warning');
      return;
    }

    const payload: Event = {
      id: editingId ?? undefined,
      name: formData.name.trim(),
      client_name: formData.client_name || null,
      client_email: formData.client_email || null,
      client_phone: formData.client_phone || null,
      event_date: formData.event_date || null,
      event_location: formData.event_location || null,
      guests: formData.guests || 1,
      pricing_mode: (formData.pricing_mode as Event['pricing_mode']) || 'per_person',
      staff_count: formData.staff_count || 0,
      staff_hours: formData.staff_hours || 0,
      include_staff_in_price: formData.include_staff_in_price ?? true,
      transport_km: formData.transport_km || 0,
      equipment_cost: formData.equipment_cost || 0,
      equipment_notes: formData.equipment_notes || null,
      notes: formData.notes || null,
      status: (formData.status as EventStatus) || 'draft',
      recipes: formData.recipes || [],
    };

    try {
      if (editingId) {
        await updateEvent(payload);
        showToast('Το event ενημερώθηκε', 'success');
      } else {
        await createEvent(payload);
        showToast('Το event δημιουργήθηκε', 'success');
      }
      resetForm();
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    }
  };

  const handleDelete = (id: number) => {
    showConfirm('Διαγραφή event;', async () => {
      try {
        await deleteEvent(id);
        showToast('Το event διαγράφηκε', 'success');
      } catch (err) {
        showToast(`Σφάλμα: ${err}`, 'error');
      }
    });
  };

  const handleStatusChange = async (id: number, status: EventStatus) => {
    try {
      await updateStatus(id, status);
      showToast('Η κατάσταση ενημερώθηκε', 'success');
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    }
  };

  const handleDuplicateEvent = async (id: number) => {
    try {
      const { duplicateEvent } = await import('./lib/tauri');
      await duplicateEvent(id);
      refresh();
      showToast('Το event αντιγράφηκε', 'success');
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    }
  };

  const handleExportPdf = async (evt: Event) => {
    const totals = calculateEventTotals(evt);
    if (!settings) {
      showToast('Δεν υπάρχουν ρυθμίσεις', 'warning');
      return;
    }

    try {
      const { exportEventPdf } = await import('./lib/tauri');
      
      // Build company info from settings
      const companyName = settings.company_name || 'My Company';
      const companyInfoParts: string[] = [];
      if (settings.company_phone) companyInfoParts.push(`Tel: ${settings.company_phone}`);
      if (settings.company_email) companyInfoParts.push(`Email: ${settings.company_email}`);
      if (settings.company_address) companyInfoParts.push(settings.company_address);
      if (settings.company_vat_number) companyInfoParts.push(`VAT: ${settings.company_vat_number}`);
      const companyInfo = companyInfoParts.length > 0 ? companyInfoParts.join(' | ') : '';
      
      const quoteData = {
        event_name: evt.name,
        event_date: evt.event_date || null,
        event_location: evt.event_location || null,
        client_name: evt.client_name || null,
        client_email: evt.client_email || null,
        client_phone: evt.client_phone || null,
        guests: evt.guests,
        menu_items: evt.recipes.map(er => {
          const recipe = recipes.find(r => r.id === er.recipe_id);
          const pricing = recipe ? getRecipePricing(recipe) : { pricePerServing: 0 };
          const pricePerServing = er.price_override ?? pricing.pricePerServing;
          return {
            name: er.recipe_name || 'Unknown',
            servings: er.servings,
            price: pricePerServing * er.servings,
          };
        }),
        food_cost: totals.costTotal,
        staff_cost: totals.staffCost,
        transport_cost: totals.transportCost,
        equipment_cost: totals.equipmentCost,
        subtotal: totals.total / (1 + settings.vat_rate / 100),
        vat_percent: settings.vat_rate,
        vat_amount: totals.total - (totals.total / (1 + settings.vat_rate / 100)),
        total: totals.total,
        price_per_person: totals.perGuest,
        notes: evt.notes || null,
        company_name: companyName,
        company_info: companyInfo,
      };

      await exportEventPdf(quoteData);
      showToast('PDF εξήχθη με επιτυχία', 'success');
    } catch (err) {
      if (String(err) !== 'Cancelled') {
        showToast(`Σφάλμα: ${err}`, 'error');
      }
    }
  };

  // Email feature removed

  const filteredEvents = events.filter(evt => {
    const matchesSearch = searchQuery === '' ||
      evt.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (evt.client_name && evt.client_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (evt.event_location && evt.event_location.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === '' || evt.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getMonthlyFixedCosts = () => {
    if (!settings || !settings.fixed_costs_json) return 0;
    const fixedCosts = parseFixedCosts(settings.fixed_costs_json);
    return calculateMonthlyFixedCosts(fixedCosts);
  };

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

  const getRecipePricing = (recipe: Recipe) => {
    if (!settings) return { pricePerServing: 0, costPerServing: 0 };

    const foodCost = calculateFoodCost(recipe);
    const foodCostPerServing = foodCost / recipe.servings;
    const monthlyFixed = getMonthlyFixedCosts();
    const mode = settings.mode;

    if (mode === 'restaurant') {
      const labourCost = (settings.labour_cost_per_hour * recipe.prep_time_minutes) / 60;
      const overheadPerServing = (settings.overhead_monthly + monthlyFixed) / settings.portions_per_month;
      const overheadCost = overheadPerServing * recipe.servings;
      const packagingCost = settings.packaging_per_portion * recipe.servings;
      const totalCost = foodCost + labourCost + overheadCost + packagingCost;
      const costPerServing = totalCost / recipe.servings;
      const suggestedPrice = costPerServing / (settings.target_food_cost_percent / 100);
      const priceWithVat = suggestedPrice * (1 + settings.vat_rate / 100);
      return { pricePerServing: priceWithVat, costPerServing };
    }

    if (mode === 'catering') {
      const disposablesCost = settings.disposables_per_person * recipe.servings;
      const totalCost = foodCost + disposablesCost;
      const costPerServing = totalCost / recipe.servings;
      const suggestedPrice = costPerServing * (1 + settings.catering_markup_percent / 100);
      const priceWithVat = suggestedPrice * (1 + settings.vat_rate / 100);
      return { pricePerServing: priceWithVat, costPerServing };
    }

    if (mode === 'private_chef') {
      const prepTimeHours = recipe.prep_time_minutes / 60;
      const chefCostForRecipe = prepTimeHours * settings.chef_fee_per_hour;
      const foodWithMarkup = foodCost * (1 + settings.food_markup_percent / 100);
      const totalCost = foodWithMarkup + chefCostForRecipe;
      const costPerServing = totalCost / recipe.servings;
      const priceWithVat = costPerServing * (1 + settings.vat_rate / 100);
      return { pricePerServing: priceWithVat, costPerServing };
    }

    return { pricePerServing: foodCostPerServing, costPerServing: foodCostPerServing };
  };

  const calculateEventTotals = (event: Event) => {
    let baseTotal = 0;
    let perPersonFromRecipes = 0;
    let costTotal = 0;

    for (const er of event.recipes) {
      const recipe = recipes.find(r => r.id === er.recipe_id);
      if (!recipe) continue;
      const pricing = getRecipePricing(recipe);
      const pricePerServing = er.price_override ?? pricing.pricePerServing;
      const servings = er.servings || 1;
      const lineTotal = pricePerServing * servings;
      baseTotal += lineTotal;
      perPersonFromRecipes += pricePerServing;
      costTotal += pricing.costPerServing * servings;
    }

    const guests = Math.max(event.guests || 1, 1);
    const staffCost = !settings
      ? 0
      : settings.staff_rate_type === 'hourly'
        ? event.staff_count * event.staff_hours * settings.staff_hourly_rate
        : event.staff_count * settings.staff_daily_rate;
    const transportCost = settings ? settings.transport_cost_per_km * event.transport_km : 0;
    const equipmentCost = event.equipment_cost || 0;
    const extras = (event.include_staff_in_price ? staffCost : 0) + transportCost + equipmentCost;

    const total = (event.pricing_mode === 'per_person' ? perPersonFromRecipes * guests : baseTotal) + extras;
    const perGuest = total / guests;
    
    // Calculate profit margin
    const profitMargin = total > 0 ? ((total - costTotal - staffCost - transportCost - equipmentCost) / total) * 100 : 0;

    return {
      total,
      perGuest,
      staffCost,
      transportCost,
      equipmentCost,
      baseTotal,
      costTotal,
      profitMargin,
    };
  };

  const statusCounts = EVENT_STATUSES.reduce<Record<EventStatus, number>>((acc, status) => {
    acc[status] = events.filter(e => e.status === status).length;
    return acc;
  }, {
    draft: 0,
    quote_sent: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  });

  return (
    <>
      <div className="toolbar">
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? '✕ Κλείσιμο' : '+ Νέο Event'}
        </button>
        <button className="btn-icon" onClick={refresh} title="Ανανέωση">🔄</button>
        
        <div className="view-toggle">
          <button 
            className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            📋 Λίστα
          </button>
          <button 
            className={`toggle-btn ${viewMode === 'calendar' ? 'active' : ''}`}
            onClick={() => setViewMode('calendar')}
          >
            📅 Ημερολόγιο
          </button>
        </div>
      </div>

      <div className="event-stats">
        <div className="stat-card">
          <span className="stat-label">Σύνολο</span>
          <span className="stat-value">{events.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">ΕΠΙΒΕΒΑΙΩΜΕΝΑ</span>
          <span className="stat-value">{statusCounts.confirmed}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">ΠΡΟΣΦΟΡΕΣ</span>
          <span className="stat-value">{statusCounts.draft + statusCounts.quote_sent}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">ΟΛΟΚΛΗΡΩΜΕΝΑ</span>
          <span className="stat-value">{statusCounts.completed}</span>
        </div>
      </div>

      <div className="search-bar">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Αναζήτηση event ή πελάτη..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button className="clear-search" onClick={() => setSearchQuery('')}>✕</button>
          )}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as EventStatus | '')}
          className="filter-select"
        >
          <option value="">Όλες οι καταστάσεις</option>
          {EVENT_STATUSES.map(stat => (
            <option key={stat} value={stat}>{EVENT_STATUS_LABELS[stat]}</option>
          ))}
        </select>
        <span className="results-count">{filteredEvents.length} / {events.length}</span>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="form">
          <h3 className="form-title">{editingId ? '✏️ Επεξεργασία Event' : '➕ Νέο Event'}</h3>

          <div className="form-row">
            <div className="form-group" style={{ flex: 2 }}>
              <label>Όνομα Event:</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Ημερομηνία:</label>
              <input
                type="date"
                value={formData.event_date || ''}
                onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Πελάτης:</label>
              <input
                type="text"
                value={formData.client_name || ''}
                onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email:</label>
              <input
                type="email"
                value={formData.client_email || ''}
                onChange={(e) => setFormData({ ...formData, client_email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Τηλέφωνο:</label>
              <input
                type="text"
                value={formData.client_phone || ''}
                onChange={(e) => setFormData({ ...formData, client_phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group" style={{ flex: 1.5 }}>
              <label>Τοποθεσία:</label>
              <input
                type="text"
                value={formData.event_location || ''}
                onChange={(e) => setFormData({ ...formData, event_location: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Καλεσμένοι:</label>
              <input
                type="number"
                min="1"
                value={formData.guests}
                onChange={(e) => setFormData({ ...formData, guests: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div className="form-group">
              <label>Mode Τιμολόγησης:</label>
              <select
                value={formData.pricing_mode}
                onChange={(e) => setFormData({ ...formData, pricing_mode: e.target.value as Event['pricing_mode'] })}
              >
                {EVENT_PRICING_MODES.map(mode => (
                  <option key={mode} value={mode}>{mode === 'per_person' ? 'Ανά άτομο' : 'Ανά event'}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Προσωπικό (#):</label>
              <input
                type="number"
                min="0"
                value={formData.staff_count}
                onChange={(e) => setFormData({ ...formData, staff_count: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="form-group">
              <label>Ώρες προσωπικού:</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={formData.staff_hours}
                onChange={(e) => setFormData({ ...formData, staff_hours: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div className="form-group checkbox">
              <label>Συμπ. προσωπικό στην τιμή:</label>
              <input
                type="checkbox"
                checked={formData.include_staff_in_price}
                onChange={(e) => setFormData({ ...formData, include_staff_in_price: e.target.checked })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Μεταφορά (χλμ):</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={formData.transport_km}
                onChange={(e) => setFormData({ ...formData, transport_km: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div className="form-group">
              <label>Εξοπλισμός (€):</label>
              <input
                type="number"
                min="0"
                step="1"
                value={formData.equipment_cost}
                onChange={(e) => setFormData({ ...formData, equipment_cost: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div className="form-group" style={{ flex: 1.5 }}>
              <label>Κατάσταση:</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as EventStatus })}
              >
                {EVENT_STATUSES.map(stat => (
                  <option key={stat} value={stat}>{EVENT_STATUS_LABELS[stat]}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Σημειώσεις εξοπλισμού:</label>
            <textarea
              value={formData.equipment_notes || ''}
              onChange={(e) => setFormData({ ...formData, equipment_notes: e.target.value })}
              rows={2}
            />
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
            <h3>Μενού / Συνταγές</h3>

            <div className="add-ingredient-row">
              <select
                value={tempRecipe.recipe_id}
                onChange={(e) => setTempRecipe({ ...tempRecipe, recipe_id: parseInt(e.target.value) })}
              >
                <option value={0}>-- Επιλέξτε συνταγή --</option>
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Μερίδες"
                value={tempRecipe.servings}
                onChange={(e) => setTempRecipe({ ...tempRecipe, servings: parseInt(e.target.value) || 1 })}
              />
              <input
                type="number"
                step="0.1"
                placeholder="Τιμή/άτομο (προαιρετικό)"
                value={tempRecipe.price_override || ''}
                onChange={(e) => setTempRecipe({ ...tempRecipe, price_override: e.target.value === '' ? null : parseFloat(e.target.value) || 0 })}
              />
              <button type="button" onClick={addRecipeToEvent}>➕</button>
            </div>

            {formData.recipes && formData.recipes.length > 0 && (
              <ul className="ingredient-list">
                {formData.recipes.map((er, idx) => (
                  <li key={`${er.recipe_id}-${idx}`}>
                    <span>{recipes.find(r => r.id === er.recipe_id)?.name || 'Συνταγή'} - {er.servings} σερβ.</span>
                    <div className="event-recipe-meta">
                      <small>{er.price_override ? `${er.price_override.toFixed(2)} €/άτομο` : 'Αυτόματη τιμολόγηση'}</small>
                      <button type="button" onClick={() => removeRecipeFromEvent(idx)}>✕</button>
                    </div>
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

      {loading && <p className="loading">Φόρτωση events...</p>}
      {error && <p className="error">Σφάλμα: {error}</p>}

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="calendar-container">
          <div className="calendar-header">
            <button className="btn-icon" onClick={prevMonth}>◀</button>
            <h3>{monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}</h3>
            <button className="btn-icon" onClick={nextMonth}>▶</button>
            <button className="btn-secondary" onClick={goToToday}>Σήμερα</button>
          </div>
          
          <div className="calendar-grid">
            {/* Day headers */}
            {dayNames.map(day => (
              <div key={day} className="calendar-day-header">{day}</div>
            ))}
            
            {/* Calendar days */}
            {(() => {
              const { daysInMonth, startingDay, year, month } = getDaysInMonth(currentMonth);
              const days = [];
              
              // Empty cells before first day
              for (let i = 0; i < startingDay; i++) {
                days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
              }
              
              // Days of month
              for (let day = 1; day <= daysInMonth; day++) {
                const dateKey = formatDateKey(year, month, day);
                const dayEvents = getEventsForDate(dateKey);
                const isToday = dateKey === formatDateKey(
                  new Date().getFullYear(),
                  new Date().getMonth(),
                  new Date().getDate()
                );
                
                days.push(
                  <div 
                    key={day} 
                    className={`calendar-day ${isToday ? 'today' : ''} ${dayEvents.length > 0 ? 'has-events' : ''}`}
                  >
                    <span className="day-number">{day}</span>
                    <div className="day-events">
                      {dayEvents.slice(0, 3).map(event => (
                        <div 
                          key={event.id} 
                          className={`day-event status-${event.status}`}
                          onClick={() => handleEdit(event)}
                          title={event.name}
                        >
                          {event.name.substring(0, 15)}{event.name.length > 15 ? '...' : ''}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="day-event more">+{dayEvents.length - 3} ακόμα</div>
                      )}
                    </div>
                  </div>
                );
              }
              
              return days;
            })()}
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="events-grid">
        {filteredEvents.map(evt => {
          const totals = calculateEventTotals(evt);
          return (
            <div key={evt.id} className="event-card card">
              <div className="event-header">
                <div>
                  <h3>{evt.name}</h3>
                  <div className="event-meta">
                    {evt.event_date && <span>📅 {evt.event_date}</span>}
                    {evt.event_location && <span>📍 {evt.event_location}</span>}
                    {evt.client_name && <span>👤 {evt.client_name}</span>}
                  </div>
                </div>
                <span className={`status-pill status-${evt.status}`}>
                  {EVENT_STATUS_LABELS[evt.status as EventStatus]}
                </span>
              </div>

              <div className="event-body">
                <div className="event-info-row">
                  <span>👥 {evt.guests} άτομα</span>
                  <span>🧾 Mode: {evt.pricing_mode === 'per_person' ? 'per person' : 'per event'}</span>
                  <span>🚚 {evt.transport_km} km</span>
                </div>

                <div className="event-recipes">
                  <h4>Μενού</h4>
                  {evt.recipes.length === 0 && <p className="empty-state">Προσθέστε συνταγές για να κοστολογήσετε</p>}
                  {evt.recipes.map((er) => {
                    const recipe = recipes.find(r => r.id === er.recipe_id);
                    if (!recipe) return null;
                    const pricing = getRecipePricing(recipe);
                    const pricePerServing = er.price_override ?? pricing.pricePerServing;
                    const lineTotal = pricePerServing * er.servings;
                    return (
                      <div key={er.id || `${er.recipe_id}-${er.servings}`} className="event-recipe-row">
                        <div>
                          <div className="event-recipe-name">{recipe.name}</div>
                          <small>{er.servings} σερβ. · {er.price_override ? 'Προσαρμ.' : 'Αυτόμ.'} τιμή</small>
                        </div>
                        <div className="event-recipe-price">{lineTotal.toFixed(2)} €</div>
                      </div>
                    );
                  })}
                </div>

                <div className="event-summary">
                  <div className="summary-item">
                    <span>Τιμή/άτομο</span>
                    <strong>{totals.perGuest.toFixed(2)} €</strong>
                  </div>
                  <div className="summary-item">
                    <span>Σύνολο Event</span>
                    <strong>{totals.total.toFixed(2)} €</strong>
                  </div>
                  <div className="summary-item subtle">
                    <span>Προσωπικό/Μεταφορά/Εξοπλισμός</span>
                    <strong>{(totals.staffCost + totals.transportCost + totals.equipmentCost).toFixed(2)} €</strong>
                  </div>
                  <div className="summary-item profit">
                    <span>Κέρδος</span>
                    <strong>{totals.profitMargin.toFixed(1)}%</strong>
                  </div>
                </div>
              </div>

              <div className="card-actions">
                <button className="btn-icon pdf" onClick={() => handleExportPdf(evt)} title="Export PDF">📄</button>
                {/* Email feature removed */}
                <select
                  value={evt.status}
                  onChange={(e) => handleStatusChange(evt.id!, e.target.value as EventStatus)}
                  className="status-select"
                >
                  {EVENT_STATUSES.map(stat => (
                    <option key={stat} value={stat}>{EVENT_STATUS_LABELS[stat]}</option>
                  ))}
                </select>
                <button className="btn-icon copy" onClick={() => handleDuplicateEvent(evt.id!)} title="Αντιγραφή">📋</button>
                <button className="btn-secondary" onClick={() => handleEdit(evt)}>✏️ Επεξεργασία</button>
                <button className="btn-danger" onClick={() => handleDelete(evt.id!)}>🗑️</button>
              </div>
            </div>
          );
        })}
        {filteredEvents.length === 0 && !loading && (
          <p className="empty-state">Δεν υπάρχουν events με αυτά τα κριτήρια</p>
        )}
        </div>
      )}

      {/* Email modal removed */}
    </>
  );
}

// ============ REPORTS TAB ============
// ============ REPORTS TAB ============
// ============ REPORTS TAB ============
function ReportsTab() {
  const { events } = useEvents();
  const { recipes } = useRecipes();
  const { ingredients } = useIngredients();
  const { settings } = useSettings();

  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());

  // Helper function to calculate food cost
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

  const getRecipePricing = (recipe: Recipe) => {
    if (!settings) return { pricePerServing: 0, costPerServing: 0 };

    const foodCost = calculateFoodCost(recipe);
    const foodCostPerServing = foodCost / recipe.servings;

    if (settings.mode === 'restaurant') {
      const labourCost = (settings.labour_cost_per_hour * recipe.prep_time_minutes) / 60;
      const totalCost = foodCost + labourCost;
      const costPerServing = totalCost / recipe.servings;
      const suggestedPrice = costPerServing / (settings.target_food_cost_percent / 100);
      const priceWithVat = suggestedPrice * (1 + settings.vat_rate / 100);
      return { pricePerServing: priceWithVat, costPerServing };
    }

    if (settings.mode === 'catering') {
      const disposablesCost = settings.disposables_per_person * recipe.servings;
      const totalCost = foodCost + disposablesCost;
      const costPerServing = totalCost / recipe.servings;
      const suggestedPrice = costPerServing * (1 + settings.catering_markup_percent / 100);
      const priceWithVat = suggestedPrice * (1 + settings.vat_rate / 100);
      return { pricePerServing: priceWithVat, costPerServing };
    }

    if (settings.mode === 'private_chef') {
      const prepTimeHours = recipe.prep_time_minutes / 60;
      const chefCostForRecipe = prepTimeHours * settings.chef_fee_per_hour;
      const foodWithMarkup = foodCost * (1 + settings.food_markup_percent / 100);
      const totalCost = foodWithMarkup + chefCostForRecipe;
      const costPerServing = totalCost / recipe.servings;
      const priceWithVat = costPerServing * (1 + settings.vat_rate / 100);
      return { pricePerServing: priceWithVat, costPerServing };
    }

    return { pricePerServing: foodCostPerServing, costPerServing: foodCostPerServing };
  };

  const calculateEventTotals = (event: Event) => {
    let baseTotal = 0;
    let perPersonFromRecipes = 0;
    let costTotal = 0;

    for (const er of event.recipes) {
      const recipe = recipes.find(r => r.id === er.recipe_id);
      if (!recipe) continue;
      const pricing = getRecipePricing(recipe);
      const pricePerServing = er.price_override ?? pricing.pricePerServing;
      const servings = er.servings || 1;
      const lineTotal = pricePerServing * servings;
      baseTotal += lineTotal;
      perPersonFromRecipes += pricePerServing;
      costTotal += pricing.costPerServing * servings;
    }

    const guests = Math.max(event.guests || 1, 1);
    const staffCost = !settings
      ? 0
      : settings.staff_rate_type === 'hourly'
        ? event.staff_count * event.staff_hours * settings.staff_hourly_rate
        : event.staff_count * settings.staff_daily_rate;
    const transportCost = settings ? settings.transport_cost_per_km * event.transport_km : 0;
    const equipmentCost = event.equipment_cost || 0;
    const extras = (event.include_staff_in_price ? staffCost : 0) + transportCost + equipmentCost;

    const total = (event.pricing_mode === 'per_person' ? perPersonFromRecipes * guests : baseTotal) + extras;
    const perGuest = total / guests;
    
    const profitMargin = total > 0 ? ((total - costTotal - staffCost - transportCost - equipmentCost) / total) * 100 : 0;

    return {
      total,
      perGuest,
      staffCost,
      transportCost,
      equipmentCost,
      baseTotal,
      costTotal,
      profitMargin,
    };
  };

  // Calculate statistics
  const getFilteredEvents = () => {
    return events.filter(e => {
      if (!e.event_date) return false;
      const eventDate = new Date(e.event_date);
      const eventYear = eventDate.getFullYear();
      const eventMonth = eventDate.getMonth();

      if (period === 'month') {
        return eventYear === selectedYear && eventMonth === selectedMonth;
      } else if (period === 'quarter') {
        const quarter = Math.floor(selectedMonth / 3);
        const eventQuarter = Math.floor(eventMonth / 3);
        return eventYear === selectedYear && eventQuarter === quarter;
      } else {
        return eventYear === selectedYear;
      }
    });
  };

  const filteredEvents = getFilteredEvents();

  // Stats calculations
  const totalEvents = filteredEvents.length;
  const completedEvents = filteredEvents.filter(e => e.status === 'completed').length;
  const confirmedEvents = filteredEvents.filter(e => e.status === 'confirmed').length;
  const cancelledEvents = filteredEvents.filter(e => e.status === 'cancelled').length;

  const calculateRevenue = () => {
    let totalRevenue = 0;
    let totalCost = 0;
    let totalGuests = 0;

    filteredEvents.forEach(event => {
      if (event.status === 'completed' || event.status === 'confirmed') {
        const totals = calculateEventTotals(event);
        if (totals) {
          totalRevenue += totals.total;
          totalCost += totals.costTotal + totals.staffCost + totals.transportCost + totals.equipmentCost;
          totalGuests += event.guests;
        }
      }
    });

    const profit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;

    return { totalRevenue, totalCost, profit, profitMargin, totalGuests };
  };

  const { totalRevenue, totalCost, profit, profitMargin, totalGuests } = calculateRevenue();

  // Top recipes
  const getTopRecipes = () => {
    const recipeCounts: Record<number, { name: string; count: number; revenue: number }> = {};

    filteredEvents.forEach(event => {
      if (event.status === 'completed' || event.status === 'confirmed') {
        event.recipes.forEach(er => {
          const recipe = recipes.find(r => r.id === er.recipe_id);
          if (!recipe) return;
          
          if (!recipeCounts[er.recipe_id]) {
            recipeCounts[er.recipe_id] = { 
              name: er.recipe_name || 'Unknown', 
              count: 0, 
              revenue: 0 
            };
          }
          recipeCounts[er.recipe_id].count += er.servings;
          
          const pricing = getRecipePricing(recipe);
          const pricePerServing = er.price_override ?? pricing.pricePerServing;
          recipeCounts[er.recipe_id].revenue += pricePerServing * er.servings;
        });
      }
    });

    return Object.values(recipeCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const topRecipes = getTopRecipes();

  // Monthly trend data
  const getMonthlyTrend = () => {
    const months: Record<string, { revenue: number; events: number }> = {};

    events.forEach(event => {
      if (!event.event_date) return;
      if (event.status !== 'completed' && event.status !== 'confirmed') return;

      const date = new Date(event.event_date);
      if (date.getFullYear() !== selectedYear) return;

      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!months[monthKey]) {
        months[monthKey] = { revenue: 0, events: 0 };
      }

      const totals = calculateEventTotals(event);
      if (totals) {
        months[monthKey].revenue += totals.total;
        months[monthKey].events += 1;
      }
    });

    return Object.entries(months)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month: monthNames[parseInt(month.split('-')[1]) - 1].substring(0, 3),
        ...data
      }));
  };

  const monthlyTrend = getMonthlyTrend();
  const maxRevenue = Math.max(...monthlyTrend.map(m => m.revenue), 1);

  const monthNames = [
    'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος',
    'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος',
    'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'
  ];

  const quarterNames = ['Ιαν-Μαρ', 'Απρ-Ιουν', 'Ιουλ-Σεπ', 'Οκτ-Δεκ'];

  return (
    <div className="reports-tab">
      <h2 className="section-title">📊 Αναφορές & Στατιστικά</h2>

      {/* Period Selector */}
      <div className="report-filters">
        <div className="filter-group">
          <label>Περίοδος:</label>
          <select value={period} onChange={(e) => setPeriod(e.target.value as any)}>
            <option value="month">Μήνας</option>
            <option value="quarter">Τρίμηνο</option>
            <option value="year">Έτος</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Έτος:</label>
          <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
            {[2024, 2025, 2026].map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>

        {period === 'month' && (
          <div className="filter-group">
            <label>Μήνας:</label>
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))}>
              {monthNames.map((name, idx) => (
                <option key={idx} value={idx}>{name}</option>
              ))}
            </select>
          </div>
        )}

        {period === 'quarter' && (
          <div className="filter-group">
            <label>Τρίμηνο:</label>
            <select value={Math.floor(selectedMonth / 3) * 3} onChange={(e) => setSelectedMonth(parseInt(e.target.value))}>
              {quarterNames.map((name, idx) => (
                <option key={idx} value={idx * 3}>{name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon">📅</div>
          <div className="kpi-content">
            <div className="kpi-value">{totalEvents}</div>
            <div className="kpi-label">Συνολικά Events</div>
          </div>
        </div>

        <div className="kpi-card success">
          <div className="kpi-icon">✅</div>
          <div className="kpi-content">
            <div className="kpi-value">{completedEvents}</div>
            <div className="kpi-label">Ολοκληρωμένα</div>
          </div>
        </div>

        <div className="kpi-card warning">
          <div className="kpi-icon">⏳</div>
          <div className="kpi-content">
            <div className="kpi-value">{confirmedEvents}</div>
            <div className="kpi-label">Επιβεβαιωμένα</div>
          </div>
        </div>

        <div className="kpi-card danger">
          <div className="kpi-icon">❌</div>
          <div className="kpi-content">
            <div className="kpi-value">{cancelledEvents}</div>
            <div className="kpi-label">Ακυρωμένα</div>
          </div>
        </div>
      </div>

      {/* Financial Stats */}
      <div className="report-section">
        <h3>💰 Οικονομικά Στοιχεία</h3>
        <div className="financial-grid">
          <div className="financial-card revenue">
            <div className="financial-label">Συνολικά Έσοδα</div>
            <div className="financial-value">{totalRevenue.toFixed(2)} €</div>
          </div>
          <div className="financial-card cost">
            <div className="financial-label">Συνολικό Κόστος</div>
            <div className="financial-value">{totalCost.toFixed(2)} €</div>
          </div>
          <div className="financial-card profit">
            <div className="financial-label">Καθαρό Κέρδος</div>
            <div className="financial-value">{profit.toFixed(2)} €</div>
          </div>
          <div className="financial-card margin">
            <div className="financial-label">Περιθώριο Κέρδους</div>
            <div className="financial-value">{profitMargin.toFixed(1)}%</div>
          </div>
          <div className="financial-card guests">
            <div className="financial-label">Συνολικοί Καλεσμένοι</div>
            <div className="financial-value">{totalGuests}</div>
          </div>
          <div className="financial-card avg">
            <div className="financial-label">Μέσος Όρος / Event</div>
            <div className="financial-value">
              {totalEvents > 0 ? (totalRevenue / totalEvents).toFixed(2) : '0.00'} €
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Chart */}
      {period === 'year' && monthlyTrend.length > 0 && (
        <div className="report-section">
          <h3>📈 Μηνιαία Εξέλιξη {selectedYear}</h3>
          <div className="chart-container">
            {monthlyTrend.map((data, idx) => (
              <div key={idx} className="chart-bar-wrapper">
                <div className="chart-bar-value">{data.revenue.toFixed(0)}€</div>
                <div 
                  className="chart-bar" 
                  style={{ height: `${(data.revenue / maxRevenue) * 150}px` }}
                >
                  <span className="chart-bar-events">{data.events}</span>
                </div>
                <div className="chart-bar-label">{data.month}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Recipes */}
      {topRecipes.length > 0 && (
        <div className="report-section">
          <h3>🏆 Top 5 Συνταγές</h3>
          <div className="top-recipes-list">
            {topRecipes.map((recipe, idx) => (
              <div key={idx} className="top-recipe-item">
                <span className="recipe-rank">#{idx + 1}</span>
                <span className="recipe-name">{recipe.name}</span>
                <span className="recipe-count">{recipe.count} μερίδες</span>
                <span className="recipe-revenue">{recipe.revenue.toFixed(2)} €</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {totalEvents === 0 && (
        <div className="empty-state">
          <span className="empty-icon">📊</span>
          <p>Δεν υπάρχουν δεδομένα για την επιλεγμένη περίοδο</p>
        </div>
      )}
    </div>
  );
}

// ============ SETTINGS TAB ============
// ============ SETTINGS TAB ============
// ============ SETTINGS TAB ============
function SettingsTab() {
  const { settings, loading, error, updateSettings, refresh: refreshSettings } = useSettings();
  const { refresh: refreshIngredients } = useIngredients();
  const { refresh: refreshRecipes } = useRecipes();
  const { showToast } = useToast();
  const [formData, setFormData] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [importResult, setImportResult] = useState<string | null>(null);
  
  // Fixed costs state
  const [fixedCosts, setFixedCosts] = useState<FixedCost[]>([]);
  const [newCost, setNewCost] = useState({ name: '', category: '', amount: 0, frequency: 'monthly' as 'monthly' | 'yearly' });

  // Sync formData with settings and parse fixed costs
  useEffect(() => {
    if (settings && !formData) {
      setFormData(settings);
      if (settings.fixed_costs_json) {
        setFixedCosts(parseFixedCosts(settings.fixed_costs_json));
      }
    }
  }, [settings, formData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    try {
      setSaving(true);
      const dataToSave = {
        ...formData,
        fixed_costs_json: stringifyFixedCosts(fixedCosts)
      };
      await updateSettings(dataToSave);
      showToast('Οι ρυθμίσεις αποθηκεύτηκαν', 'success');
    } catch (err) {
      showToast(`Σφάλμα: ${err}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFixedCost = () => {
    if (!newCost.name || newCost.name.trim() === '') {
      alert('Συμπληρώστε το όνομα του εξόδου');
      return;
    }
    if (!newCost.amount || newCost.amount <= 0) {
      alert('Συμπληρώστε το ποσό (> 0)');
      return;
    }

    const costToAdd: FixedCost = {
      id: generateId(),
      name: newCost.name.trim(),
      category: newCost.category || 'Λοιπά',
      amount: newCost.amount,
      frequency: newCost.frequency || 'monthly',
    };

    setFixedCosts([...fixedCosts, costToAdd]);
    setNewCost({ name: '', category: 'Λοιπά', amount: 0, frequency: 'monthly' });
  };

  const handleRemoveFixedCost = (id: string) => {
    setFixedCosts(fixedCosts.filter(cost => cost.id !== id));
  };

  const refreshAll = () => { refreshIngredients(); refreshRecipes(); refreshSettings(); setFormData(null); };

  const handleExportBackup = async () => {
    try {
      const { saveBackupToFile } = await import('./lib/tauri');
      const result = await saveBackupToFile();
      setImportResult(result);
      setTimeout(() => setImportResult(null), 5000);
    } catch (err) { if (String(err) !== 'Ακυρώθηκε') alert(`Σφάλμα: ${err}`); }
  };

  const handleImportBackup = async () => {
    try {
      const { loadBackupFromFile } = await import('./lib/tauri');
      const result = await loadBackupFromFile();
      setImportResult(result);
      refreshAll();
      setTimeout(() => setImportResult(null), 5000);
    } catch (err) { if (String(err) !== 'Ακυρώθηκε') alert(`Σφάλμα: ${err}`); }
  };

  const handleImportFnbJson = async () => {
    try {
      const { loadFnbRecipeManagerJson } = await import('./lib/tauri');
      const result = await loadFnbRecipeManagerJson();
      setImportResult(result);
      refreshAll();
      setTimeout(() => setImportResult(null), 5000);
    } catch (err) { if (String(err) !== 'Ακυρώθηκε') alert(`Σφάλμα: ${err}`); }
  };

  const handleImportFnbCsv = async () => {
    try {
      const { loadFnbRecipeManagerCsv } = await import('./lib/tauri');
      const result = await loadFnbRecipeManagerCsv();
      setImportResult(result);
      refreshAll();
      setTimeout(() => setImportResult(null), 5000);
    } catch (err) { if (String(err) !== 'Ακυρώθηκε') alert(`Σφάλμα: ${err}`); }
  };

  const handleImportSimpleCsv = async () => {
    try {
      const { loadSimpleCsv } = await import('./lib/tauri');
      const result = await loadSimpleCsv();
      setImportResult(result);
      refreshIngredients();
      setTimeout(() => setImportResult(null), 5000);
    } catch (err) { if (String(err) !== 'Ακυρώθηκε') alert(`Σφάλμα: ${err}`); }
  };

  if (loading) return <p className="loading">Φόρτωση ρυθμίσεων...</p>;
  if (error) return <p className="error">Σφάλμα: {error}</p>;
  if (!formData) return null;

  const currentMode = formData.mode;
  const monthlyFixedTotal = calculateMonthlyFixedCosts(fixedCosts);

  return (
    <div className="settings-layout">
      {/* LEFT COLUMN */}
      <div className="settings-panel">
        {/* MODE SELECTOR */}
        <div className="card mode-selector-card">
          <h3 className="card-title">🎯 Τρόπος Λειτουργίας</h3>
          <div className="mode-buttons">
            <button
              type="button"
              className={`mode-btn ${currentMode === 'restaurant' ? 'active' : ''}`}
              onClick={() => setFormData({ ...formData, mode: 'restaurant' })}
            >
              <span className="mode-icon">🍽️</span>
              <span className="mode-name">Restaurant</span>
              <span className="mode-desc">Σταθερή κουζίνα</span>
            </button>
            <button
              type="button"
              className={`mode-btn ${currentMode === 'catering' ? 'active' : ''}`}
              onClick={() => setFormData({ ...formData, mode: 'catering' })}
            >
              <span className="mode-icon">🎪</span>
              <span className="mode-name">Catering</span>
              <span className="mode-desc">Events & Εκδηλώσεις</span>
            </button>
            <button
              type="button"
              className={`mode-btn ${currentMode === 'private_chef' ? 'active' : ''}`}
              onClick={() => setFormData({ ...formData, mode: 'private_chef' })}
            >
              <span className="mode-icon">👨‍🍳</span>
              <span className="mode-name">Private Chef</span>
              <span className="mode-desc">Ιδιωτικός σεφ</span>
            </button>
          </div>
        </div>

        {/* MODE-SPECIFIC SETTINGS */}
        <form onSubmit={handleSubmit} className="card">
          <h3 className="card-title">
            {currentMode === 'restaurant' && '🍽️ Ρυθμίσεις Restaurant'}
            {currentMode === 'catering' && '🎪 Ρυθμίσεις Catering'}
            {currentMode === 'private_chef' && '👨‍🍳 Ρυθμίσεις Private Chef'}
          </h3>

          {/* RESTAURANT MODE */}
          {currentMode === 'restaurant' && (
            <>
              <div className="setting-group">
                <h4>💼 Εργασία</h4>
                <div className="form-group">
                  <label>Κόστος εργασίας (€/ώρα):</label>
                  <input type="number" step="0.5" min="0" value={formData.labour_cost_per_hour} onChange={(e) => setFormData({ ...formData, labour_cost_per_hour: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="setting-group">
                <h4>🏢 Overheads</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label>Μηνιαία έξοδα (€):</label>
                    <input type="number" step="10" min="0" value={formData.overhead_monthly} onChange={(e) => setFormData({ ...formData, overhead_monthly: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="form-group">
                    <label>Μερίδες/μήνα:</label>
                    <input type="number" min="1" value={formData.portions_per_month} onChange={(e) => setFormData({ ...formData, portions_per_month: parseInt(e.target.value) || 1 })} />
                  </div>
                </div>
                <p className="calc-result">= {((formData.overhead_monthly + monthlyFixedTotal) / formData.portions_per_month).toFixed(2)} €/μερίδα</p>
              </div>

              

              <div className="setting-group">
                <h4>📦 Συσκευασία</h4>
                <div className="form-group">
                  <label>Κόστος (€/μερίδα):</label>
                  <input type="number" step="0.05" min="0" value={formData.packaging_per_portion} onChange={(e) => setFormData({ ...formData, packaging_per_portion: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="setting-group">
                <h4>💰 Τιμολόγηση</h4>
                <div className="form-group">
                  <label>Target Food Cost (%):</label>
                  <input type="number" step="1" min="1" max="100" value={formData.target_food_cost_percent} onChange={(e) => setFormData({ ...formData, target_food_cost_percent: parseFloat(e.target.value) || 30 })} />
                </div>
              </div>
            </>
          )}

          {/* CATERING MODE */}
          {currentMode === 'catering' && (
            <>
              <div className="setting-group">
                <h4>👥 Προσωπικό</h4>
                
                {/* Rate type selector */}
                <div className="rate-type-selector">
                  <label>
                    <input
                      type="radio"
                      name="staff_rate_type"
                      value="hourly"
                      checked={formData.staff_rate_type === 'hourly'}
                      onChange={(e) => setFormData({ ...formData, staff_rate_type: e.target.value as 'hourly' | 'daily' })}
                    />
                    Ωρομίσθιο
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="staff_rate_type"
                      value="daily"
                      checked={formData.staff_rate_type === 'daily'}
                      onChange={(e) => setFormData({ ...formData, staff_rate_type: e.target.value as 'hourly' | 'daily' })}
                    />
                    Ημερομίσθιο
                  </label>
                </div>

                {/* Conditional rate fields */}
                {formData.staff_rate_type === 'hourly' ? (
                  <div className="form-group">
                    <label>Ωρομίσθιο προσωπικού (€/ώρα):</label>
                    <input type="number" step="0.5" min="0" value={formData.staff_hourly_rate} onChange={(e) => setFormData({ ...formData, staff_hourly_rate: parseFloat(e.target.value) || 0 })} />
                  </div>
                ) : (
                  <div className="form-group">
                    <label>Ημερομίσθιο προσωπικού (€/ημέρα):</label>
                    <input type="number" step="1" min="0" value={formData.staff_daily_rate} onChange={(e) => setFormData({ ...formData, staff_daily_rate: parseFloat(e.target.value) || 0 })} />
                  </div>
                )}
              </div>
              <div className="setting-group">
                <h4>🚗 Μεταφορά</h4>
                <div className="form-group">
                  <label>Κόστος μεταφοράς (€/χλμ):</label>
                  <input type="number" step="0.05" min="0" value={formData.transport_cost_per_km} onChange={(e) => setFormData({ ...formData, transport_cost_per_km: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="setting-group">
                <h4>🍽️ Αναλώσιμα</h4>
                <div className="form-group">
                  <label>Κόστος αναλώσιμων (€/άτομο):</label>
                  <input type="number" step="0.1" min="0" value={formData.disposables_per_person} onChange={(e) => setFormData({ ...formData, disposables_per_person: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="setting-group">
                <h4>💰 Κέρδος</h4>
                <div className="form-group">
                  <label>Markup (%):</label>
                  <input type="number" step="1" min="0" value={formData.catering_markup_percent} onChange={(e) => setFormData({ ...formData, catering_markup_percent: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
            </>
          )}

          {/* PRIVATE CHEF MODE */}
          {currentMode === 'private_chef' && (
            <>
              <div className="setting-group">
                <h4>👨‍🍳 Chef</h4>
                
                {/* Rate type selector for chef */}
                <div className="rate-type-selector">
                  <label>
                    <input
                      type="radio"
                      name="chef_rate_type"
                      value="hourly"
                      checked={formData.chef_rate_type === 'hourly'}
                      onChange={(e) => setFormData({ ...formData, chef_rate_type: e.target.value as 'hourly' | 'daily' })}
                    />
                    Ωρομίσθιο
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="chef_rate_type"
                      value="daily"
                      checked={formData.chef_rate_type === 'daily'}
                      onChange={(e) => setFormData({ ...formData, chef_rate_type: e.target.value as 'hourly' | 'daily' })}
                    />
                    Ημερομίσθιο
                  </label>
                </div>

                {/* Conditional rate fields for chef */}
                {formData.chef_rate_type === 'hourly' ? (
                  <div className="form-group">
                    <label>Αμοιβή Chef (€/ώρα):</label>
                    <input type="number" step="1" min="0" value={formData.chef_fee_per_hour} onChange={(e) => setFormData({ ...formData, chef_fee_per_hour: parseFloat(e.target.value) || 0 })} />
                  </div>
                ) : (
                  <div className="form-group">
                    <label>Αμοιβή Chef (€/ημέρα):</label>
                    <input type="number" step="1" min="0" value={formData.chef_daily_rate} onChange={(e) => setFormData({ ...formData, chef_daily_rate: parseFloat(e.target.value) || 0 })} />
                  </div>
                )}
              </div>
              
              <div className="setting-group">
                <h4>👥 Βοηθοί</h4>
                
                {/* Rate type selector for assistants */}
                <div className="rate-type-selector">
                  <label>
                    <input
                      type="radio"
                      name="assistant_rate_type"
                      value="hourly"
                      checked={formData.assistant_rate_type === 'hourly'}
                      onChange={(e) => setFormData({ ...formData, assistant_rate_type: e.target.value as 'hourly' | 'daily' })}
                    />
                    Ωρομίσθιο
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="assistant_rate_type"
                      value="daily"
                      checked={formData.assistant_rate_type === 'daily'}
                      onChange={(e) => setFormData({ ...formData, assistant_rate_type: e.target.value as 'hourly' | 'daily' })}
                    />
                    Ημερομίσθιο
                  </label>
                </div>

                {/* Conditional rate fields for assistants */}
                {formData.assistant_rate_type === 'hourly' ? (
                  <div className="form-group">
                    <label>Αμοιβή βοηθού (€/ώρα):</label>
                    <input type="number" step="1" min="0" value={formData.assistant_fee_per_hour} onChange={(e) => setFormData({ ...formData, assistant_fee_per_hour: parseFloat(e.target.value) || 0 })} />
                  </div>
                ) : (
                  <div className="form-group">
                    <label>Αμοιβή βοηθού (€/ημέρα):</label>
                    <input type="number" step="1" min="0" value={formData.assistant_daily_rate} onChange={(e) => setFormData({ ...formData, assistant_daily_rate: parseFloat(e.target.value) || 0 })} />
                  </div>
                )}
              </div>

              <div className="setting-group">
                <h4>🚗 Μεταφορά</h4>
                <div className="form-group">
                  <label>Κόστος μεταφοράς (€/χλμ):</label>
                  <input type="number" step="0.05" min="0" value={formData.transport_cost_per_km} onChange={(e) => setFormData({ ...formData, transport_cost_per_km: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="setting-group">
                <h4>🍴 Υλικά</h4>
                <div className="form-group">
                  <label>Markup υλικών (%):</label>
                  <input type="number" step="1" min="0" value={formData.food_markup_percent} onChange={(e) => setFormData({ ...formData, food_markup_percent: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
            </>
          )}

          {/* COMMON: VAT */}
          <div className="setting-group">
            <h4>📋 ΦΠΑ</h4>
            <div className="form-group">
              <label>ΦΠΑ (%):</label>
              <input type="number" step="1" min="0" max="100" value={formData.vat_rate} onChange={(e) => setFormData({ ...formData, vat_rate: parseFloat(e.target.value) || 0 })} />
            </div>
          </div>

          <button type="submit" className="btn-save" disabled={saving}>
            {saving ? '⏳ Αποθήκευση...' : '💾 Αποθήκευση Ρυθμίσεων'}
          </button>
        </form>
        
        {/* FIXED COSTS - ΠΑΝΤΑ ΟΡΑΤΟ, ΕΚΤΟΣ FORM */}
        <div className="card">
          <h3 className="card-title">🏢 Πάγια Μηνιαία Έξοδα</h3>
          <p className="card-desc">Μηνιαίο σύνολο: <strong>{monthlyFixedTotal.toFixed(2)} €</strong></p>

          <div className="fixed-costs-list">
            {fixedCosts.map(cost => (
              <div key={cost.id} className="fixed-cost-item">
                <div className="fixed-cost-info">
                  <span className="fixed-cost-name">{cost.name}</span>
                  <span className="fixed-cost-category">{cost.category}</span>
                </div>
                <div className="fixed-cost-amount">
                  {cost.amount.toFixed(2)} €/{cost.frequency === 'monthly' ? 'μήνα' : 'έτος'}
                </div>
                <button type="button" className="btn-icon delete small" onClick={() => handleRemoveFixedCost(cost.id)}>✕</button>
              </div>
            ))}
          </div>

          <div className="add-fixed-cost">
            <input type="text" placeholder="Όνομα εξόδου" value={newCost.name || ''} onChange={(e) => setNewCost({ ...newCost, name: e.target.value })} />
            <select value={newCost.category} onChange={(e) => setNewCost({ ...newCost, category: e.target.value })}>
              {FIXED_COST_CATEGORIES.map(cat => (<option key={cat} value={cat}>{cat}</option>))}
            </select>
            <input type="number" placeholder="Ποσό" step="1" min="0" value={newCost.amount || ''} onChange={(e) => setNewCost({ ...newCost, amount: parseFloat(e.target.value) || 0 })} />
            <select value={newCost.frequency} onChange={(e) => setNewCost({ ...newCost, frequency: e.target.value as 'monthly' | 'yearly' })}>
              <option value="monthly">Μηνιαίο</option>
              <option value="yearly">Ετήσιο</option>
            </select>
            <button type="button" className="btn-icon add small" onClick={handleAddFixedCost}>➕</button>
          </div>
          
          <p className="helper-text" style={{marginTop: '10px'}}>
            💡 Τα πάγια έξοδα προστίθενται στα overheads (Restaurant) ή υπολογίζονται στα Events (Catering/Private Chef)
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN - Import/Export */}
      <div className="settings-panel">
        {/* Company Info Section */}
        <div className="card">
          <h3 className="card-title">🏢 Στοιχεία Επιχείρησης</h3>
          <p className="card-desc">Θα εμφανίζονται στις προσφορές PDF</p>
          
          <div className="form-group">
            <label>Επωνυμία:</label>
            <input
              type="text"
              placeholder="π.χ. Evochia Catering"
              value={formData.company_name || ''}
              onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
            />
          </div>
          
          <div className="form-group">
            <label>Email:</label>
            <input
              type="email"
              placeholder="info@company.com"
              value={formData.company_email || ''}
              onChange={(e) => setFormData({ ...formData, company_email: e.target.value })}
            />
          </div>
          
          <div className="form-group">
            <label>Τηλέφωνο:</label>
            <input
              type="tel"
              placeholder="+30 210 1234567"
              value={formData.company_phone || ''}
              onChange={(e) => setFormData({ ...formData, company_phone: e.target.value })}
            />
          </div>
          
          <div className="form-group">
            <label>Διεύθυνση:</label>
            <textarea
              rows={2}
              placeholder="Οδός, Αριθμός, ΤΚ Πόλη"
              value={formData.company_address || ''}
              onChange={(e) => setFormData({ ...formData, company_address: e.target.value })}
            />
          </div>
          
          <div className="form-group">
            <label>ΑΦΜ:</label>
            <input
              type="text"
              placeholder="123456789"
              value={formData.company_vat_number || ''}
              onChange={(e) => setFormData({ ...formData, company_vat_number: e.target.value })}
            />
          </div>
          
          <p className="helper-text" style={{marginTop: '10px'}}>
            💡 Συμπληρώστε τα στοιχεία για επαγγελματικές προσφορές
          </p>
        </div>
        
        {/* Backup Section */}
        <div className="card">
          <h3 className="card-title">💾 Backup & Restore</h3>
          <div className="btn-row">
            <button type="button" onClick={handleExportBackup} className="btn-export">📥 Εξαγωγή</button>
            <button type="button" onClick={handleImportBackup} className="btn-import">📤 Εισαγωγή</button>
          </div>
        </div>

        {/* F&B Recipe Manager Pro Section */}
        <div className="card highlight-card">
          <h3 className="card-title purple">📲 F&B Recipe Manager Pro</h3>
          <p className="card-desc">Import από το HTML app</p>
          <div className="btn-column">
            <button type="button" onClick={handleImportFnbJson} className="btn-fnb-json">📋 Import JSON</button>
            <button type="button" onClick={handleImportFnbCsv} className="btn-fnb-csv">📊 Import CSV</button>
          </div>
        </div>

        {/* Simple CSV Section */}
        <div className="card">
          <h3 className="card-title">📄 CSV Υλικών</h3>
          <button type="button" onClick={handleImportSimpleCsv} className="btn-csv">Επιλογή αρχείου</button>
        </div>

        {/* Import Result */}
        {importResult && (
          <div className={`result-box ${importResult.includes('✅') ? 'success' : 'info'}`}>
            {importResult}
          </div>
        )}
      </div>
    </div>
  );
}

function AppWithToast() {
  return (
    <ToastProvider>
      <App />
    </ToastProvider>
  );
}

export default AppWithToast;

