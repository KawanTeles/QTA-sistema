import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { EventWithRelations } from './api/events';

interface FiltersValue {
  search: string;
  setSearch: (v: string) => void;
  categoryIds: string[];
  toggleCategory: (id: string) => void;
  clearCategories: () => void;
  responsibleIds: string[];
  toggleResponsible: (id: string) => void;
  showHolidays: boolean;
  setShowHolidays: (v: boolean) => void;
  clear: () => void;
  isActive: boolean;
}

const FiltersContext = createContext<FiltersValue | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [search, setSearch] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [responsibleIds, setResponsibleIds] = useState<string[]>([]);
  const [showHolidays, setShowHolidays] = useState(true);

  const toggleCategory = (id: string) =>
    setCategoryIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  const clearCategories = () => setCategoryIds([]);
  const toggleResponsible = (id: string) =>
    setResponsibleIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  const clear = () => {
    setSearch('');
    setCategoryIds([]);
    setResponsibleIds([]);
    setShowHolidays(true);
  };

  const isActive = search.trim().length > 0 || categoryIds.length > 0 || responsibleIds.length > 0 || !showHolidays;

  const value = useMemo(
    () => ({
      search,
      setSearch,
      categoryIds,
      toggleCategory,
      clearCategories,
      responsibleIds,
      toggleResponsible,
      showHolidays,
      setShowHolidays,
      clear,
      isActive,
    }),
    [search, categoryIds, responsibleIds, showHolidays, isActive]
  );

  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useFilters precisa estar dentro de FiltersProvider');
  return ctx;
}

export function applyFilters(events: EventWithRelations[], filters: FiltersValue): EventWithRelations[] {
  const search = filters.search.trim().toLowerCase();
  return events.filter((ev) => {
    if (!filters.showHolidays && ev.type === 'feriado') return false;
    if (filters.categoryIds.length > 0 && (!ev.category_id || !filters.categoryIds.includes(ev.category_id))) return false;
    if (filters.responsibleIds.length > 0 && !ev.responsible_ids.some((id) => filters.responsibleIds.includes(id))) return false;
    if (search && !ev.title.toLowerCase().includes(search)) return false;
    return true;
  });
}
