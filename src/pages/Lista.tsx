import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FilterBar } from '../components/FilterBar';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { EventDateBlock } from '../components/EventDateBlock';
import { Skeleton, EmptyState, ErrorState } from '../components/States';
import { EventModal } from '../components/EventModal';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useFilters, applyFilters } from '../lib/filters';
import { useAuth } from '../lib/auth';
import { canEdit } from '../lib/permissions';
import { MONTH_NAMES, formatRangeShort, weekdayShortOf, todayISO } from '../lib/dateUtils';
import { IconPlus } from '../components/icons';
import { MOTION } from '../lib/motion';
import type { EventWithRelations } from '../lib/api/events';

const MAX_PROXIMOS = 5;
const NEUTRAL_COLOR = '#52605E';

export default function Lista() {
  const { events, loading, error, reload } = useEvents();
  const { categories, responsibles } = useReferenceData();
  const { settings } = useSettings();
  const filters = useFilters();
  const { role } = useAuth();
  const [editing, setEditing] = useState<EventWithRelations | null | 'new'>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // Atalho vindo do botão "Novo evento" do topo ou do botão flutuante (AppShell),
  // ambos navegam para cá com ?novo=1.
  useEffect(() => {
    if (searchParams.get('novo') === '1' && canEdit(role)) {
      setEditing('new');
      setSearchParams(
        (prev) => {
          prev.delete('novo');
          return prev;
        },
        { replace: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, role]);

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

  /** "a N" para eventos de vários dias, ou a sigla do dia da semana para eventos de um dia só. */
  function dateBlockSecondary(ev: EventWithRelations) {
    if (ev.start_date === ev.end_date) return weekdayShortOf(ev.start_date);
    return `a ${Number(ev.end_date.split('-')[2])}`;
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
      <FilterBar resultCount={filtered.length} inlineCategories />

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

          {events.length === 0 ? (
            <EmptyState message="Seu QTA está vazio. Toque em + para adicionar o primeiro evento." />
          ) : (
            (() => {
              let globalIndex = -1;
              return byMonth.map((group, monthIdx) => (
                <section key={monthIdx}>
                  <h2 className="sticky top-0 z-10 bg-fundo px-4 py-2 text-sm font-semibold uppercase tracking-wide text-texto-suave">
                    {MONTH_NAMES[monthIdx]} de {year}
                  </h2>
                  {group.length === 0 ? (
                    <EmptyState variant="dashed" message={`Nada marcado em ${MONTH_NAMES[monthIdx].toLowerCase()}.`} />
                  ) : (
                    <ul className="divide-y divide-linha bg-white">
                      {group.map((ev) => {
                        globalIndex++;
                        const stagger = globalIndex < MOTION.staggerMaxItems;
                        const cat = categoryOf(ev.category_id);
                        const names = responsibleNames(ev.responsible_ids);
                        const isPast = ev.end_date < today;
                        const isNext = ev.id === proximoId;
                        return (
                          <li
                            key={ev.id}
                            className={stagger ? 'animate-fade-in-up' : ''}
                            style={stagger ? { animationDelay: `${globalIndex * MOTION.staggerInterval}ms` } : undefined}
                          >
                            <button
                              type="button"
                              onClick={() => setEditing(ev)}
                              className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-[opacity,background-color,transform] duration-200 ease-standard active:scale-[0.98] active:bg-fundo active:duration-100 ${
                                isPast ? 'opacity-50' : ''
                              }`}
                            >
                              <EventDateBlock
                                color={cat?.color ?? NEUTRAL_COLOR}
                                day={Number(ev.start_date.split('-')[2])}
                                secondary={dateBlockSecondary(ev)}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium text-noite">{ev.title}</span>
                                  {isNext && (
                                    <span className="rounded-sm bg-sol px-1.5 py-0.5 text-[10px] font-semibold text-noite">Próximo</span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-texto-suave">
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
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              ));
            })()
          )}
        </div>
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
