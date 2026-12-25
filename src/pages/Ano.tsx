import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilterBar } from '../components/FilterBar';
import { PageHeader } from '../components/PageHeader';
import { CategoryLegend } from '../components/CategoryLegend';
import { Skeleton, ErrorState, EmptyState } from '../components/States';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useFilters, applyFilters } from '../lib/filters';
import { buildMonthMatrix, eventCoversDate, MONTH_NAMES, WEEKDAY_LETTERS, todayISO } from '../lib/dateUtils';
import type { EventWithRelations } from '../lib/api/events';

export default function Ano() {
  const { events, loading, error } = useEvents();
  const { categories } = useReferenceData();
  const { settings } = useSettings();
  const filters = useFilters();
  const navigate = useNavigate();

  const year = settings?.year ?? new Date().getFullYear();
  const filtered = useMemo(() => applyFilters(events, filters), [events, filters]);
  const today = todayISO();

  function eventsOn(iso: string): EventWithRelations[] {
    return filtered.filter((ev) => eventCoversDate(ev, iso));
  }

  function categoryDotsOn(iso: string): string[] {
    const colors: string[] = [];
    const seen = new Set<string>();
    for (const ev of eventsOn(iso)) {
      if (!ev.category_id || seen.has(ev.category_id)) continue;
      const color = categories.find((c) => c.id === ev.category_id)?.color;
      if (!color) continue;
      seen.add(ev.category_id);
      colors.push(color);
      if (colors.length === 3) break;
    }
    return colors;
  }

  function monthEventCount(month0: number): number {
    const matrix = buildMonthMatrix(year, month0);
    const inMonthIsos = matrix.flat().filter((c) => c.inMonth);
    const start = inMonthIsos[0]?.iso;
    const end = inMonthIsos[inMonthIsos.length - 1]?.iso;
    if (!start || !end) return 0;
    return filtered.filter((ev) => ev.start_date <= end && ev.end_date >= start).length;
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title={settings?.name ?? 'QTA'} description="Visão geral do ano, mês a mês." />
      <FilterBar />
      <CategoryLegend categories={categories} />

      {loading && <Skeleton lines={6} />}
      {error && <ErrorState message={error} />}
      {!loading && !error && events.length === 0 && (
        <EmptyState message="Seu QTA está vazio. Toque em + para adicionar o primeiro evento." />
      )}

      {!loading && !error && (
        <div className="grid flex-1 grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {MONTH_NAMES.map((name, month0) => {
            const matrix = buildMonthMatrix(year, month0);
            const count = monthEventCount(month0);
            const isCurrentMonth = year === new Date().getFullYear() && month0 === new Date().getMonth();
            return (
              <div
                key={month0}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/mes?y=${year}&m=${month0}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/mes?y=${year}&m=${month0}`);
                  }
                }}
                className={`cursor-pointer rounded-md border bg-white p-3 transition-colors duration-200 ease-standard hover:border-noite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul ${
                  isCurrentMonth ? 'border-sol bg-sol/5' : 'border-linha'
                }`}
              >
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-noite">
                    {name}
                    {isCurrentMonth && <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wide text-sol">Atual</span>}
                  </span>
                  {count > 0 && (
                    <span className="text-[11px] text-texto-suave">
                      {count} {count === 1 ? 'evento' : 'eventos'}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] text-texto-leve">
                  {WEEKDAY_LETTERS.map((w, i) => (
                    <span key={i}>{w}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5">
                  {matrix.flat().map((cell) => {
                    const dots = cell.inMonth ? categoryDotsOn(cell.iso) : [];
                    const isToday = cell.iso === today;
                    return (
                      <div key={cell.iso} className={`flex h-7 flex-col items-center justify-center ${cell.inMonth ? '' : 'opacity-40'}`}>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                            cell.inMonth ? 'text-noite' : 'text-texto-leve'
                          } ${isToday ? 'ring-2 ring-sol' : ''}`}
                        >
                          {cell.day}
                        </span>
                        <span className="mt-0.5 flex h-1 items-center gap-0.5" aria-hidden="true">
                          {dots.map((color, i) => (
                            <span key={i} className="h-1 w-1 rounded-full" style={{ backgroundColor: color }} />
                          ))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
