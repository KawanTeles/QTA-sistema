import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchPublicCalendar, type PublicCalendarData, type PublicEvent } from '../lib/api/publicCalendar';
import { Skeleton, EmptyState, ErrorState } from '../components/States';
import { MONTH_NAMES, formatRange } from '../lib/dateUtils';

export default function Publico() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicCalendarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    fetchPublicCalendar(token)
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  const byMonth = useMemo(() => {
    if (!data) return [];
    const groups: PublicEvent[][] = Array.from({ length: 12 }, () => []);
    for (const ev of data.events) {
      const m = Number(ev.start_date.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) groups[m].push(ev);
    }
    return groups;
  }, [data]);

  function categoryOf(id: string | null) {
    return data?.categories.find((c) => c.id === id) ?? null;
  }

  function responsibleNames(ids: string[]) {
    return ids.map((id) => data?.responsibles.find((r) => r.id === id)?.name).filter(Boolean) as string[];
  }

  return (
    <div className="min-h-[100dvh] bg-fundo">
      <header className="border-b border-linha bg-noite px-4 py-4 md:bg-white">
        <h1 className="break-words text-xl font-semibold text-white md:text-noite">{data?.settings?.name ?? 'QTA'}</h1>
        <p className="mt-1 text-sm text-white/70 md:text-texto-suave">Calendário — somente leitura</p>
      </header>

      {loading && <Skeleton lines={6} />}
      {error && <ErrorState message={error} />}

      {!loading && !error && data && (
        <div>
          {byMonth.every((g) => g.length === 0) && <EmptyState message="Nenhum evento para mostrar." />}
          {byMonth.map(
            (group, monthIdx) =>
              group.length > 0 && (
                <section key={monthIdx}>
                  <h2 className="bg-fundo px-4 py-2 text-sm font-semibold uppercase tracking-wide text-texto-suave">
                    {MONTH_NAMES[monthIdx]} de {data.settings?.year}
                  </h2>
                  <ul className="divide-y divide-linha bg-white">
                    {group.map((ev) => {
                      const cat = categoryOf(ev.category_id);
                      const names = responsibleNames(ev.responsible_ids);
                      return (
                        <li key={ev.id} className="px-4 py-3">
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
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )
          )}
        </div>
      )}
    </div>
  );
}
