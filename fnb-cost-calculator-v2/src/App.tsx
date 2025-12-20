import { useState } from 'react';
import { useIngredients } from './hooks/useIngredients';
import { useRecipes } from './hooks/useRecipes';
import { useSettings } from './hooks/useSettings';
import { useEvents } from './hooks/useEvents';
import { MODE_LABELS } from './types';
import { ToastProvider } from './components/Toast';
import {
  IngredientsTab,
  RecipesTab,
  EventsTab,
  ReportsTab,
  SettingsTab,
} from './components/tabs';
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

function AppWithToast() {
  return (
    <ToastProvider>
      <App />
    </ToastProvider>
  );
}

export default AppWithToast;

