import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FilterBar } from '../components/FilterBar';
import { Skeleton, ErrorState } from '../components/States';
import { EventModal } from '../components/EventModal';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useFilters, applyFilters } from '../lib/filters';
import { useAuth } from '../lib/auth';
import { canEdit } from '../lib/permissions';
import { buildMonthMatrix, eventCoversDate, MONTH_NAMES, WEEKDAY_LETTERS, todayISO } from '../lib/dateUtils';
import { IconChevronLeft, IconChevronRight } from '../components/icons';
import type { EventWithRelations } from '../lib/api/events';

export default function Mes() {
  const { events, loading, error, reload } = useEvents();
  const { categories } = useReferenceData();
  const { settings } = useSettings();
  const filters = useFilters();
  const { role } = useAuth();
  const editable = canEdit(role);

  const [searchParams] = useSearchParams();
  const now = new Date();
  const hasMonthParam = searchParams.has('m');
  const paramYear = Number(searchParams.get('y'));
  const paramMonth = Number(searchParams.get('m'));
  const [year, setYear] = useState(paramYear || settings?.year || now.getFullYear());
  const [month0, setMonth0] = useState(hasMonthParam && paramMonth >= 0 && paramMonth <= 11 ? paramMonth : now.getMonth());
  const [modal, setModal] = useState<{ event?: EventWithRelations; date?: string } | null>(null);

  const filtered = useMemo(() => applyFilters(events, filters), [events, filters]);
  const matrix = useMemo(() => buildMonthMatrix(year, month0), [year, month0]);
  const today = todayISO();

  function eventsOn(iso: string) {
    return filtered.filter((ev) => eventCoversDate(ev, iso));
  }

  function categoryColor(id: string | null) {
    return categories.find((c) => c.id === id)?.color ?? '#52605E';
  }

  function changeMonth(delta: number) {
    let m = month0 + delta;
    let y = year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setMonth0(m);
    setYear(y);
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between border-b border-linha bg-white px-4 py-4">
        <button type="button" onClick={() => changeMonth(-1)} aria-label="Mês anterior" className="flex h-11 w-11 items-center justify-center text-noite">
          <IconChevronLeft />
        </button>
        <h1 className="text-lg font-semibold text-noite">
          {MONTH_NAMES[month0]} {year}
        </h1>
        <button type="button" onClick={() => changeMonth(1)} aria-label="Próximo mês" className="flex h-11 w-11 items-center justify-center text-noite">
          <IconChevronRight />
        </button>
      </header>
      <FilterBar />

      {loading && <Skeleton lines={6} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <div className="flex-1 overflow-x-auto px-2 py-2">
          <div className="grid min-w-[560px] grid-cols-7 text-center text-xs font-semibold text-texto-suave">
            {WEEKDAY_LETTERS.map((w, i) => (
              <div key={i} className="py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid min-w-[560px] grid-cols-7 gap-1">
            {matrix.flat().map((cell) => {
              const dayEvents = eventsOn(cell.iso);
              const isToday = cell.iso === today;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    if (dayEvents.length === 1) setModal({ event: dayEvents[0] });
                    else if (editable) setModal({ date: cell.iso });
                  }}
                  className={`flex min-h-[78px] flex-col items-start gap-1 rounded-sm border p-1.5 text-left ${
                    cell.inMonth ? 'border-linha bg-white' : 'border-transparent bg-fundo text-texto-leve'
                  }`}
                >
                  <span className={`text-xs font-medium ${isToday ? 'rounded-sm bg-sol px-1.5 text-noite' : 'text-noite'}`}>{cell.day}</span>
                  <div className="flex w-full flex-col gap-0.5">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <span
                        key={ev.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setModal({ event: ev });
                        }}
                        className="truncate rounded-sm px-1 py-0.5 text-[10px] font-medium text-fundo"
                        style={{ backgroundColor: categoryColor(ev.category_id) }}
                      >
                        {ev.title}
                      </span>
                    ))}
                    {dayEvents.length > 2 && <span className="text-[10px] text-texto-suave">+{dayEvents.length - 2}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {modal && (
        <EventModal event={modal.event} initialDate={modal.date} onClose={() => setModal(null)} onSaved={reload} />
      )}
    </div>
  );
}
