import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { listAllEvents, type EventWithRelations } from './api/events';

interface EventsValue {
  events: EventWithRelations[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const EventsContext = createContext<EventsValue>({ events: [], loading: true, error: null, reload: async () => {} });

export function EventsProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<EventWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setError(null);
      const data = await listAllEvents();
      setEvents(data);
    } catch {
      setError('Não foi possível carregar os eventos.');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, [reload]);

  return <EventsContext.Provider value={{ events, loading, error, reload }}>{children}</EventsContext.Provider>;
}

export function useEvents() {
  return useContext(EventsContext);
}
