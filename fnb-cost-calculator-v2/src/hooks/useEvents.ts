import { useState, useEffect, useCallback } from 'react';
import type { Event, EventStatus } from '../types';
import * as api from '../lib/tauri';

export function useEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const createEvent = async (event: Event): Promise<number> => {
    const id = await api.createEvent(event);
    await fetchEvents();
    return id;
  };

  const updateEvent = async (event: Event): Promise<void> => {
    await api.updateEvent(event);
    await fetchEvents();
  };

  const deleteEvent = async (id: number): Promise<void> => {
    await api.deleteEvent(id);
    await fetchEvents();
  };

  const updateStatus = async (eventId: number, status: EventStatus): Promise<void> => {
    await api.updateEventStatus(eventId, status);
    await fetchEvents();
  };

  return {
    events,
    loading,
    error,
    refresh: fetchEvents,
    createEvent,
    updateEvent,
    deleteEvent,
    updateStatus,
  };
}
