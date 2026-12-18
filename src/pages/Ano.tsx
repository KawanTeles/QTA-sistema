import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilterBar } from '../components/FilterBar';
import { Skeleton, ErrorState } from '../components/States';
import { useEvents } from '../lib/eventsStore';
import { useSettings } from '../lib/settingsStore';
import { useFilters, applyFilters } from '../lib/filters';
import { buildMonthMatrix, eventCoversDate, MONTH_NAMES, WEEKDAY_LETTERS, todayISO } from '../lib/dateUtils';

export default function Ano() {
  const { events, loading, error } = useEvents();
  const { settings } = useSettings();
  const filters = useFilters();
  const navigate = useNavigate();

  const year = settings?.year ?? new Date().getFullYear();
  const filtered = useMemo(() => applyFilters(events, filters), [events, filters]);
  const today = todayISO();

  function hasEvent(iso: string) {
    return filtered.some((ev) => eventCoversDate(ev, iso));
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
        <div className="grid flex-1 grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {MONTH_NAMES.map((name, month0) => {
            const matrix = buildMonthMatrix(year, month0);
            return (
              <div key={month0} className="rounded-md border border-linha bg-white p-3">
                <button
                  type="button"
                  onClick={() => navigate(`/mes?y=${year}&m=${month0}`)}
                  className="mb-2 text-sm font-semibold text-noite"
                >
                  {name}
                </button>
                <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] text-texto-leve">
                  {WEEKDAY_LETTERS.map((w, i) => (
                    <span key={i}>{w}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5">
                  {matrix.flat().map((cell) => {
                    const marked = cell.inMonth && hasEvent(cell.iso);
                    const isToday = cell.iso === today;
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => navigate(`/mes?y=${year}&m=${month0}`)}
                        aria-label={`${cell.day} de ${name}${marked ? ', tem evento' : ''}`}
                        className={`flex h-7 flex-col items-center justify-center text-[11px] ${
                          cell.inMonth ? 'text-noite' : 'text-texto-leve'
                        }`}
                      >
                        <span className={isToday ? 'flex h-5 w-5 items-center justify-center rounded-full bg-sol text-noite' : ''}>
                          {cell.day}
                        </span>
                        <span aria-hidden="true" className={`mt-0.5 h-1 w-1 rounded-full ${marked ? 'bg-brasa' : 'bg-transparent'}`} />
                      </button>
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
