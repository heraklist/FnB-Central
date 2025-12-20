import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { Settings } from '../types';

// Global state για να μοιράζεται μεταξύ components
let globalSettings: Settings | null = null;
let listeners: Set<(settings: Settings | null) => void> = new Set();

function notifyListeners(settings: Settings | null) {
  globalSettings = settings;
  listeners.forEach(listener => listener(settings));
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(globalSettings);
  const [loading, setLoading] = useState(!globalSettings);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await invoke<Settings>('get_settings');
      notifyListeners(data);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Subscribe to global state changes
    const listener = (newSettings: Settings | null) => {
      setSettings(newSettings);
    };
    listeners.add(listener);

    // Fetch if no global settings
    if (!globalSettings) {
      fetchSettings();
    }

    return () => {
      listeners.delete(listener);
    };
  }, [fetchSettings]);

  const updateSettings = async (newSettings: Settings) => {
    try {
      await invoke('update_settings', { settings: newSettings });
      notifyListeners(newSettings); // Immediately update all listeners
      return true;
    } catch (err) {
      setError(String(err));
      throw err;
    }
  };

  return {
    settings,
    loading,
    error,
    updateSettings,
    refresh: fetchSettings,
  };
}
