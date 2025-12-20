import { useState } from 'react';
import { useEvents } from '../../hooks/useEvents';
import { useRecipes } from '../../hooks/useRecipes';
import { useIngredients } from '../../hooks/useIngredients';
import { useSettings } from '../../hooks/useSettings';
import type { Event, Recipe } from '../../types';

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
          <select value={period} onChange={(e) => setPeriod(e.target.value as 'month' | 'quarter' | 'year')}>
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

export default ReportsTab;
