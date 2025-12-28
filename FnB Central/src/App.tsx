import { useState, lazy, Suspense, useCallback, useMemo } from 'react';
import { useIngredients } from './hooks/useIngredients';
import { useRecipes } from './hooks/useRecipes';
import { useSettings } from './hooks/useSettings';
import { useEvents } from './hooks/useEvents';
import { MODE_LABELS } from './types';
import { ToastProvider } from './components/Toast';
import UndoToast from './components/shared/UndoToast';
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts';
import './App.css';

// Lazy load tab components for better initial load performance
const IngredientsTab = lazy(() => import('./components/tabs/IngredientsTab'));
const RecipesTab = lazy(() => import('./components/tabs/RecipesTab'));
const EventsTab = lazy(() => import('./components/tabs/EventsTab'));
const ReportsTab = lazy(() => import('./components/tabs/ReportsTab'));
const SettingsTab = lazy(() => import('./components/tabs/SettingsTab'));

// Loading spinner component
const TabLoader = () => (
  <div className="tab-loader">
    <div className="spinner"></div>
    <p>Φόρτωση...</p>
  </div>
);

type Tab = 'recipes' | 'events' | 'ingredients' | 'reports' | 'settings';

// Tab titles mapping for header
const TAB_TITLES: Record<Tab, string> = {
  recipes: '📖 Συνταγές',
  events: '🎪 Events',
  ingredients: '📦 Υλικά',
  reports: '📊 Αναφορές',
  settings: '⚙️ Ρυθμίσεις',
};

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('recipes');
  const { ingredients } = useIngredients();
  const { recipes } = useRecipes();
  const { settings } = useSettings();
  const { events } = useEvents();

  // Initialize keyboard shortcuts
  useKeyboardShortcuts();

  // Memoize mode to prevent unnecessary re-renders
  const currentMode = useMemo(() => settings?.mode || 'restaurant', [settings?.mode]);

  // Memoize counts to prevent re-renders when data content changes but not length
  const counts = useMemo(() => ({
    recipes: recipes.length,
    events: events.length,
    ingredients: ingredients.length,
  }), [recipes.length, events.length, ingredients.length]);

  // Stable tab change handlers with useCallback
  const handleTabChange = useCallback((tab: Tab) => {
    setActiveTab(tab);
  }, []);

  return (
    <>
      <a href="#main-content" className="skip-link">Μετάβαση στο περιεχόμενο</a>
      <div className="app-container">
        {/* Top Navigation Bar */}
        <nav className="top-nav" role="tablist" aria-label="Κύρια πλοήγηση">
          <div className="nav-brand">
            <span className="logo">🍳</span>
            <h1>FnB Cost</h1>
          </div>
          <div className="nav-tabs">
            <button
              role="tab"
              aria-selected={activeTab === 'ingredients'}
              aria-controls="panel-ingredients"
              id="tab-ingredients"
              className={`nav-item ${activeTab === 'ingredients' ? 'active' : ''}`}
              onClick={() => handleTabChange('ingredients')}
            >
              <span className="nav-icon">📦</span>
              <span className="nav-label">Υλικά</span>
              <span className="nav-badge">{counts.ingredients}</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'recipes'}
              aria-controls="panel-recipes"
              id="tab-recipes"
              className={`nav-item ${activeTab === 'recipes' ? 'active' : ''}`}
              onClick={() => handleTabChange('recipes')}
            >
              <span className="nav-icon">📖</span>
              <span className="nav-label">Συνταγές</span>
              <span className="nav-badge">{counts.recipes}</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'events'}
              aria-controls="panel-events"
              id="tab-events"
              className={`nav-item ${activeTab === 'events' ? 'active' : ''}`}
              onClick={() => handleTabChange('events')}
            >
              <span className="nav-icon">🎪</span>
              <span className="nav-label">Events</span>
              <span className="nav-badge">{counts.events}</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'reports'}
              aria-controls="panel-reports"
              id="tab-reports"
              className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
              onClick={() => handleTabChange('reports')}
            >
              <span className="nav-icon">📊</span>
              <span className="nav-label">Αναφορές</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'settings'}
              aria-controls="panel-settings"
              id="tab-settings"
              className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => handleTabChange('settings')}
            >
              <span className="nav-icon">⚙️</span>
              <span className="nav-label">Ρυθμίσεις</span>
            </button>
          </div>
          <div className="mode-indicator">
            <span className="mode-label">MODE:</span>
            <span className="mode-value">{MODE_LABELS[currentMode]}</span>
          </div>
        </nav>

        {/* Main Content */}
        <main className="main-content" id="main-content">
        <header className="content-header">
          <h2>{TAB_TITLES[activeTab]}</h2>
        </header>

        <div className="content-body">
          <Suspense fallback={<TabLoader />}>
            <div
              role="tabpanel"
              id="panel-ingredients"
              aria-labelledby="tab-ingredients"
              hidden={activeTab !== 'ingredients'}
            >
              {activeTab === 'ingredients' && <IngredientsTab />}
            </div>
            <div
              role="tabpanel"
              id="panel-recipes"
              aria-labelledby="tab-recipes"
              hidden={activeTab !== 'recipes'}
            >
              {activeTab === 'recipes' && <RecipesTab />}
            </div>
            <div
              role="tabpanel"
              id="panel-events"
              aria-labelledby="tab-events"
              hidden={activeTab !== 'events'}
            >
              {activeTab === 'events' && <EventsTab />}
            </div>
            <div
              role="tabpanel"
              id="panel-reports"
              aria-labelledby="tab-reports"
              hidden={activeTab !== 'reports'}
            >
              {activeTab === 'reports' && <ReportsTab />}
            </div>
            <div
              role="tabpanel"
              id="panel-settings"
              aria-labelledby="tab-settings"
              hidden={activeTab !== 'settings'}
            >
              {activeTab === 'settings' && <SettingsTab />}
            </div>
          </Suspense>
        </div>
      </main>

      {/* Undo Toast Notification */}
      <UndoToast />
      </div>
    </>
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

