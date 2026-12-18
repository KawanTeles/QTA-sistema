import { useMemo, useState } from 'react';
import { FilterBar } from '../components/FilterBar';
import { Skeleton, EmptyState, ErrorState } from '../components/States';
import { EventModal } from '../components/EventModal';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useFilters, applyFilters } from '../lib/filters';
import { useAuth } from '../lib/auth';
import { canEdit } from '../lib/permissions';
import { MONTH_NAMES, formatRange } from '../lib/dateUtils';
import { IconPlus } from '../components/icons';
import type { EventWithRelations } from '../lib/api/events';

export default function Lista() {
  const { events, loading, error, reload } = useEvents();
  const { categories, responsibles } = useReferenceData();
  const { settings } = useSettings();
  const filters = useFilters();
  const { role } = useAuth();
  const [editing, setEditing] = useState<EventWithRelations | null | 'new'>(null);

  const year = settings?.year ?? new Date().getFullYear();

  const byMonth = useMemo(() => {
    const filtered = applyFilters(events, filters);
    const groups: EventWithRelations[][] = Array.from({ length: 12 }, () => []);
    for (const ev of filtered) {
      const month = Number(ev.start_date.slice(5, 7)) - 1;
      if (month >= 0 && month < 12) groups[month].push(ev);
    }
    return groups;
  }, [events, filters]);

  function categoryOf(id: string | null) {
    return categories.find((c) => c.id === id) ?? null;
  }

  function responsibleNames(ids: string[]) {
    return ids.map((id) => responsibles.find((r) => r.id === id)?.name).filter(Boolean) as string[];
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-linha bg-white px-4 py-4">
        <h1 className="break-words text-xl font-semibold text-noite">{settings?.name ?? 'QTA'}</h1>
      </header>
      <FilterBar />

      {loading && <Skeleton lines={6} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <div className="flex-1">
          {byMonth.every((g) => g.length === 0) && <EmptyState message="Nenhum evento encontrado." />}
          {byMonth.map(
            (group, monthIdx) =>
              group.length > 0 && (
                <section key={monthIdx}>
                  <h2 className="bg-fundo px-4 py-2 text-sm font-semibold uppercase tracking-wide text-texto-suave">
                    {MONTH_NAMES[monthIdx]} de {year}
                  </h2>
                  <ul className="divide-y divide-linha bg-white">
                    {group.map((ev) => {
                      const cat = categoryOf(ev.category_id);
                      const names = responsibleNames(ev.responsible_ids);
                      return (
                        <li key={ev.id}>
                          <button
                            type="button"
                            onClick={() => setEditing(ev)}
                            className="flex w-full flex-col gap-1 px-4 py-3 text-left"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-medium text-noite">{ev.title}</span>
                              <span className="shrink-0 text-sm text-texto-suave">{formatRange(ev.start_date, ev.end_date)}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-texto-suave">
                              {cat && (
                                <span className="flex items-center gap-1">
                                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                                  {cat.name}
                                </span>
                              )}
                              {ev.start_time && <span>{ev.start_time.slice(0, 5)}</span>}
                              {ev.location && <span>{ev.location}</span>}
                              {names.length > 0 && <span>{names.join(', ')}</span>}
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )
          )}
        </div>
      )}

      {canEdit(role) && (
        <button
          type="button"
          onClick={() => setEditing('new')}
          aria-label="Novo evento"
          className="fixed bottom-24 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-sol text-noite shadow-sm md:bottom-8 md:right-8"
        >
          <IconPlus width={24} height={24} />
        </button>
      )}

      {editing && (
        <EventModal
          event={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </div>
  );
}
