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
            onClick={() => handleTabChange('recipes')}
          >
            <span className="nav-icon">📖</span>
            <span className="nav-label">Συνταγές</span>
            <span className="nav-badge">{counts.recipes}</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'events' ? 'active' : ''}`}
            onClick={() => handleTabChange('events')}
          >
            <span className="nav-icon">🎪</span>
            <span className="nav-label">Events</span>
            <span className="nav-badge">{counts.events}</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'ingredients' ? 'active' : ''}`}
            onClick={() => handleTabChange('ingredients')}
          >
            <span className="nav-icon">📦</span>
            <span className="nav-label">Υλικά</span>
            <span className="nav-badge">{counts.ingredients}</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => handleTabChange('reports')}
          >
            <span className="nav-icon">📊</span>
            <span className="nav-label">Αναφορές</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => handleTabChange('settings')}
          >
            <span className="nav-icon">⚙️</span>
            <span className="nav-label">Ρυθμίσεις</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="app-version">v1.0.1</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="content-header">
          <h2>{TAB_TITLES[activeTab]}</h2>
        </header>

        <div className="content-body">
          <Suspense fallback={<TabLoader />}>
            {activeTab === 'ingredients' && <IngredientsTab />}
            {activeTab === 'events' && <EventsTab />}
            {activeTab === 'reports' && <ReportsTab />}
            {activeTab === 'recipes' && <RecipesTab />}
            {activeTab === 'settings' && <SettingsTab />}
          </Suspense>
        </div>
      </main>

      {/* Undo Toast Notification */}
      <UndoToast />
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

