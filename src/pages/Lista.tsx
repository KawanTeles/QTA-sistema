import { useMemo, useState } from 'react';
import { FilterBar } from '../components/FilterBar';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { CategoryLegend } from '../components/CategoryLegend';
import { Skeleton, EmptyState, ErrorState } from '../components/States';
import { EventModal } from '../components/EventModal';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useFilters, applyFilters } from '../lib/filters';
import { useAuth } from '../lib/auth';
import { canEdit } from '../lib/permissions';
import { categoryTint } from '../lib/color';
import { MONTH_NAMES, formatRangeShort, weekdayShortOf, todayISO } from '../lib/dateUtils';
import { IconPlus } from '../components/icons';
import { MOTION } from '../lib/motion';
import type { EventWithRelations } from '../lib/api/events';

const MAX_PROXIMOS = 5;

export default function Lista() {
  const { events, loading, error, reload } = useEvents();
  const { categories, responsibles } = useReferenceData();
  const { settings } = useSettings();
  const filters = useFilters();
  const { role } = useAuth();
  const [editing, setEditing] = useState<EventWithRelations | null | 'new'>(null);

  const year = settings?.year ?? new Date().getFullYear();
  const today = todayISO();

  const filtered = useMemo(() => applyFilters(events, filters), [events, filters]);

  const byMonth = useMemo(() => {
    const groups: EventWithRelations[][] = Array.from({ length: 12 }, () => []);
    for (const ev of filtered) {
      const month = Number(ev.start_date.slice(5, 7)) - 1;
      if (month >= 0 && month < 12) groups[month].push(ev);
    }
    return groups;
  }, [filtered]);

  const proximosEventos = useMemo(
    () =>
      filtered
        .filter((ev) => ev.end_date >= today)
        .sort((a, b) => a.start_date.localeCompare(b.start_date))
        .slice(0, MAX_PROXIMOS),
    [filtered, today],
  );
  const proximoId = proximosEventos[0]?.id;

  function categoryOf(id: string | null) {
    return categories.find((c) => c.id === id) ?? null;
  }

  function responsibleNames(ids: string[]) {
    return ids.map((id) => responsibles.find((r) => r.id === id)?.name).filter(Boolean) as string[];
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title={settings?.name ?? 'QTA'}
        description="Todos os eventos do calendário."
        action={
          canEdit(role) && (
            <Button variant="primary" className="hidden md:inline-flex" onClick={() => setEditing('new')}>
              <IconPlus width={18} height={18} />
              Novo evento
            </Button>
          )
        }
      />
      <FilterBar resultCount={filtered.length} />
      <CategoryLegend categories={categories} />

      {loading && <Skeleton lines={6} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <div className="flex-1">
          {proximosEventos.length > 0 && (
            <section className="border-b border-linha bg-white">
              <h2 className="px-4 pt-3 text-sm font-semibold text-noite">Próximos eventos</h2>
              <ul className="divide-y divide-linha">
                {proximosEventos.map((ev) => {
                  const cat = categoryOf(ev.category_id);
                  return (
                    <li key={ev.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <div className="flex min-w-0 items-center gap-2">
                        {cat && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cat.color }} />}
                        <span className="truncate text-noite">{ev.title}</span>
                      </div>
                      <span className="shrink-0 text-xs text-texto-suave">{formatRangeShort(ev.start_date, ev.end_date)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {byMonth.every((g) => g.length === 0) &&
            (events.length === 0 ? (
              <EmptyState message="Seu QTA está vazio. Toque em + para adicionar o primeiro evento." />
            ) : (
              <EmptyState message="Nenhum evento encontrado." />
            ))}
          {(() => {
            let globalIndex = -1;
            return byMonth.map(
              (group, monthIdx) =>
                group.length > 0 && (
                  <section key={monthIdx}>
                    <h2 className="sticky top-0 z-10 bg-fundo px-4 py-2 text-sm font-semibold uppercase tracking-wide text-texto-suave">
                      {MONTH_NAMES[monthIdx]} de {year}
                    </h2>
                    <ul className="divide-y divide-linha bg-white">
                      {group.map((ev) => {
                        globalIndex++;
                        const stagger = globalIndex < MOTION.staggerMaxItems;
                        const cat = categoryOf(ev.category_id);
                        const names = responsibleNames(ev.responsible_ids);
                        const isPast = ev.end_date < today;
                        const isNext = ev.id === proximoId;
                        const [, , dayNum] = ev.start_date.split('-');
                        return (
                          <li
                            key={ev.id}
                            className={stagger ? 'animate-fade-in-up' : ''}
                            style={stagger ? { animationDelay: `${globalIndex * MOTION.staggerInterval}ms` } : undefined}
                          >
                            <button
                              type="button"
                              onClick={() => setEditing(ev)}
                              className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-[opacity,background-color,transform] duration-200 ease-standard active:scale-[0.98] active:bg-fundo active:duration-100 ${
                                isPast ? 'opacity-50' : ''
                              }`}
                            >
                            <div className="flex w-10 shrink-0 flex-col items-center pt-0.5">
                              <span className="text-xl font-semibold leading-none text-noite">{Number(dayNum)}</span>
                              <span className="mt-0.5 text-[10px] uppercase text-texto-leve">{weekdayShortOf(ev.start_date)}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium text-noite">{ev.title}</span>
                                {isNext && (
                                  <span className="rounded-sm bg-sol px-1.5 py-0.5 text-[10px] font-semibold text-noite">Próximo</span>
                                )}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-texto-suave">
                                {cat &&
                                  (() => {
                                    const { text } = categoryTint(cat.color);
                                    return (
                                      <span className="flex items-center gap-1" style={{ color: ev.type === 'feriado' ? text : undefined }}>
                                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                                        {cat.name}
                                      </span>
                                    );
                                  })()}
                                {ev.start_date !== ev.end_date && <span>{formatRangeShort(ev.start_date, ev.end_date)}</span>}
                                {ev.start_time && <span>{ev.start_time.slice(0, 5)}</span>}
                                {ev.location && <span>{ev.location}</span>}
                                {names.length > 0 && <span>{names.join(', ')}</span>}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                    </ul>
                  </section>
                )
            );
          })()}
        </div>
      )}

      {canEdit(role) && (
        <button
          type="button"
          onClick={() => setEditing('new')}
          aria-label="Novo evento"
          className="fixed bottom-24 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-sol text-noite shadow-sm transition-transform duration-200 ease-standard hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noite focus-visible:ring-offset-2 md:hidden"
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
