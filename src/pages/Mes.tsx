import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FilterBar } from '../components/FilterBar';
import { CategoryLegend } from '../components/CategoryLegend';
import { Skeleton, ErrorState, EmptyState } from '../components/States';
import { EventModal } from '../components/EventModal';
import { Button } from '../components/Button';
import { Tooltip } from '../components/Tooltip';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useFilters, applyFilters } from '../lib/filters';
import { useAuth } from '../lib/auth';
import { canEdit } from '../lib/permissions';
import { categoryTint } from '../lib/color';
import {
  buildMonthMatrix,
  eventCoversDate,
  MONTH_NAMES,
  WEEKDAY_LETTERS,
  WEEKDAY_SHORT,
  isWeekendColumn,
  todayISO,
  formatShort,
} from '../lib/dateUtils';
import { IconChevronLeft, IconChevronRight, IconPlus } from '../components/icons';
import type { EventWithRelations } from '../lib/api/events';

type Cell = { iso: string; inMonth: boolean; day: number };

interface Segment {
  event: EventWithRelations;
  startCol: number;
  span: number;
}

const MAX_LANES = 3;

function buildSegments(week: Cell[], events: EventWithRelations[]): Segment[] {
  const weekStart = week[0].iso;
  const weekEnd = week[6].iso;
  const segments: Segment[] = [];
  for (const ev of events) {
    if (ev.end_date < weekStart || ev.start_date > weekEnd) continue;
    const clipStart = ev.start_date > weekStart ? ev.start_date : weekStart;
    const clipEnd = ev.end_date < weekEnd ? ev.end_date : weekEnd;
    const startCol = week.findIndex((c) => c.iso === clipStart);
    const endCol = week.findIndex((c) => c.iso === clipEnd);
    if (startCol === -1 || endCol === -1) continue;
    segments.push({ event: ev, startCol, span: endCol - startCol + 1 });
  }
  segments.sort((a, b) => b.span - a.span || a.startCol - b.startCol);
  return segments;
}

function assignLanes(segments: Segment[]) {
  const lanes: Segment[][] = [];
  const overflowByCol = Array(7).fill(0) as number[];
  const placedIds = new Set<string>();
  for (const seg of segments) {
    let placed = false;
    for (let laneIdx = 0; laneIdx < MAX_LANES; laneIdx++) {
      const lane = lanes[laneIdx] ?? (lanes[laneIdx] = []);
      const overlaps = lane.some((s) => !(seg.startCol + seg.span <= s.startCol || s.startCol + s.span <= seg.startCol));
      if (!overlaps) {
        lane.push(seg);
        placed = true;
        placedIds.add(seg.event.id);
        break;
      }
    }
    if (!placed) {
      for (let c = seg.startCol; c < seg.startCol + seg.span; c++) overflowByCol[c]++;
    }
  }
  return { lanes, overflowByCol, placedIds };
}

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
  const [year, setYear] = useState(paramYear || now.getFullYear());
  const [month0, setMonth0] = useState(hasMonthParam && paramMonth >= 0 && paramMonth <= 11 ? paramMonth : now.getMonth());

  const appliedSettingsDefault = useRef(false);
  useEffect(() => {
    if (appliedSettingsDefault.current || paramYear || !settings) return;
    appliedSettingsDefault.current = true;
    if (settings.year !== now.getFullYear()) {
      setYear(settings.year);
      if (!hasMonthParam) setMonth0(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const [modal, setModal] = useState<{ event?: EventWithRelations; date?: string } | null>(null);
  const [openOverflowIso, setOpenOverflowIso] = useState<string | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const today = todayISO();
  const [selectedDate, setSelectedDate] = useState(() => {
    const initialYear = paramYear || now.getFullYear();
    return today.startsWith(`${initialYear}-`) ? today : null;
  });

  const filtered = useMemo(() => applyFilters(events, filters), [events, filters]);
  const matrix = useMemo(() => buildMonthMatrix(year, month0), [year, month0]);

  function eventsOn(iso: string) {
    return filtered.filter((ev) => eventCoversDate(ev, iso));
  }

  function categoryColor(id: string | null) {
    return categories.find((c) => c.id === id)?.color ?? '#52605E';
  }

  function changeMonth(delta: number) {
    appliedSettingsDefault.current = true;
    setDirection(delta >= 0 ? 1 : -1);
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
    setOpenOverflowIso(null);
  }

  function goToToday() {
    if (settings && settings.year !== new Date().getFullYear()) return;
    appliedSettingsDefault.current = true;
    const realMonth = new Date().getMonth();
    setDirection(realMonth >= month0 ? 1 : -1);
    setYear(new Date().getFullYear());
    setMonth0(realMonth);
  }

  // Atalhos de teclado: setas trocam de mês, "t" volta para hoje (quando o ano
  // atual existe neste calendário). Ignorado enquanto o foco está em um campo.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (modal) return;
      if (e.key === 'ArrowLeft') changeMonth(-1);
      else if (e.key === 'ArrowRight') changeMonth(1);
      else if (e.key === 't' || e.key === 'T') goToToday();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month0, year, modal, settings]);

  // Deslizar para o lado troca de mês no celular.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  function onTouchStart(e: React.TouchEvent) {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  }
  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dy) < 40) changeMonth(dx < 0 ? 1 : -1);
  }

  function openDayCreate(iso: string) {
    if (!editable) return;
    setModal({ date: iso });
  }

  function selectMobileDay(iso: string, alreadySelected: boolean) {
    if (alreadySelected) {
      openDayCreate(iso);
    } else {
      setSelectedDate(iso);
    }
  }

  const selectedDayEvents = selectedDate ? eventsOn(selectedDate) : [];

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between border-b border-linha bg-noite px-4 py-4 md:bg-white">
        <button
          type="button"
          onClick={() => changeMonth(-1)}
          aria-label="Mês anterior"
          className="flex h-11 w-11 items-center justify-center rounded-sm text-white transition-colors duration-200 ease-standard hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol md:text-noite md:hover:bg-fundo"
        >
          <IconChevronLeft />
        </button>
        <h1 className="text-lg font-semibold text-white md:text-noite">
          {MONTH_NAMES[month0]} {year}
        </h1>
        <button
          type="button"
          onClick={() => changeMonth(1)}
          aria-label="Próximo mês"
          className="flex h-11 w-11 items-center justify-center rounded-sm text-white transition-colors duration-200 ease-standard hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol md:text-noite md:hover:bg-fundo"
        >
          <IconChevronRight />
        </button>
      </header>
      <FilterBar />
      <CategoryLegend categories={categories} />

      {loading && <Skeleton lines={6} />}
      {error && <ErrorState message={error} />}
      {!loading && !error && events.length === 0 && (
        <EmptyState message="Seu QTA está vazio. Toque em + para adicionar o primeiro evento." />
      )}

      {!loading && !error && (
        <>
          {/* Desktop/tablet: faixas contínuas */}
          <div
            key={`desktop-${year}-${month0}`}
            className={`hidden min-w-0 flex-1 overflow-x-auto px-2 py-2 md:block ${
              direction === 1 ? 'animate-shift-in-right' : 'animate-shift-in-left'
            }`}
            onClick={() => setOpenOverflowIso(null)}
          >
            <div className="grid min-w-[700px] grid-cols-7 text-center text-xs font-semibold text-texto-suave">
              {WEEKDAY_SHORT.map((w, i) => (
                <div key={i} className="py-1 capitalize">
                  {w}
                </div>
              ))}
            </div>
            {matrix.map((week, weekIdx) => {
              const segments = buildSegments(week, filtered);
              const { lanes, overflowByCol, placedIds } = assignLanes(segments);
              return (
                <div
                  key={weekIdx}
                  className="relative grid min-w-[700px] grid-cols-7 gap-x-px border-b border-linha"
                  style={{ gridTemplateRows: `28px repeat(${MAX_LANES}, 20px) 16px` }}
                >
                  {week.map((cell, i) => {
                    const isToday = cell.iso === today;
                    const canCreate = editable && overflowByCol[i] === 0 && eventsOn(cell.iso).length === 0;
                    return (
                      <div
                        key={cell.iso}
                        role={canCreate ? 'button' : undefined}
                        tabIndex={canCreate ? 0 : undefined}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canCreate) openDayCreate(cell.iso);
                        }}
                        onKeyDown={(e) => {
                          if (canCreate && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            openDayCreate(cell.iso);
                          }
                        }}
                        style={{ gridColumn: i + 1, gridRow: 1 }}
                        className={`flex items-start justify-end px-1 pt-0.5 ${isWeekendColumn(i) ? 'bg-fundo/60' : ''} ${
                          cell.inMonth ? '' : 'opacity-40'
                        } ${canCreate ? 'cursor-pointer' : ''}`}
                      >
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium text-noite ${
                            isToday ? 'ring-2 ring-sol' : ''
                          }`}
                        >
                          {cell.day}
                        </span>
                      </div>
                    );
                  })}

                  {lanes.map((lane, laneIdx) =>
                    lane.map((seg) => {
                      const isHoliday = seg.event.type === 'feriado';
                      const color = categoryColor(seg.event.category_id);
                      const { bg, text } = categoryTint(color);
                      return (
                        <button
                          key={`${seg.event.id}-${weekIdx}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModal({ event: seg.event });
                          }}
                          style={{
                            gridColumn: `${seg.startCol + 1} / span ${seg.span}`,
                            gridRow: laneIdx + 2,
                            backgroundColor: isHoliday ? 'transparent' : bg,
                            color: text,
                            borderColor: isHoliday ? color : 'transparent',
                          }}
                          className={`truncate rounded-sm px-1.5 text-left text-[11px] font-medium transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol ${
                            isHoliday ? 'border-l-2' : ''
                          }`}
                        >
                          {seg.event.title}
                        </button>
                      );
                    }),
                  )}

                  {week.map((cell, i) => {
                    if (overflowByCol[i] === 0) return null;
                    const extra = eventsOn(cell.iso).filter((ev) => !placedIds.has(ev.id));
                    return (
                      <div key={`ov-${cell.iso}`} style={{ gridColumn: i + 1, gridRow: MAX_LANES + 2 }} className="relative flex justify-end px-1">
                        <Tooltip label={`Ver mais ${overflowByCol[i]} evento(s) deste dia`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenOverflowIso((prev) => (prev === cell.iso ? null : cell.iso));
                            }}
                            className="text-[10px] font-medium text-texto-suave hover:text-noite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sol"
                          >
                            +{overflowByCol[i]}
                          </button>
                        </Tooltip>
                        {openOverflowIso === cell.iso && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-full z-30 mt-1 w-52 rounded-sm border border-linha bg-white p-2 shadow-sm"
                          >
                            <ul className="space-y-1">
                              {extra.map((ev) => (
                                <li key={ev.id}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModal({ event: ev });
                                      setOpenOverflowIso(null);
                                    }}
                                    className="w-full truncate rounded-sm px-1.5 py-1 text-left text-xs text-noite hover:bg-fundo"
                                  >
                                    {ev.title}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Celular: grade compacta + agenda do dia selecionado */}
          <div
            key={`mobile-${year}-${month0}`}
            className={`flex flex-1 flex-col md:hidden ${direction === 1 ? 'animate-shift-in-right' : 'animate-shift-in-left'}`}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-texto-suave">
              {WEEKDAY_LETTERS.map((w, i) => (
                <div key={i} className="py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5 px-2">
              {matrix.flat().map((cell) => {
                const isToday = cell.iso === today;
                const isSelected = cell.iso === selectedDate;
                const dayEvents = eventsOn(cell.iso);
                const colors = (() => {
                  const out: string[] = [];
                  const seen = new Set<string>();
                  for (const ev of dayEvents) {
                    if (!ev.category_id || seen.has(ev.category_id)) continue;
                    seen.add(ev.category_id);
                    out.push(categoryColor(ev.category_id));
                    if (out.length === 3) break;
                  }
                  return out;
                })();
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => selectMobileDay(cell.iso, isSelected)}
                    aria-pressed={isSelected}
                    className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded-sm transition-colors duration-200 ease-standard ${
                      isSelected ? 'bg-fundo' : ''
                    } ${cell.inMonth ? '' : 'opacity-40'}`}
                  >
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium text-noite ${isToday ? 'ring-2 ring-sol' : ''}`}>
                      {cell.day}
                    </span>
                    <span className="flex h-1 gap-0.5">
                      {colors.map((c, i) => (
                        <span key={i} className="h-1 w-1 rounded-full" style={{ backgroundColor: c }} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex-1 border-t border-linha">
              <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-texto-suave">
                {selectedDate ? formatShort(selectedDate) : 'Selecione um dia'}
              </p>
              {selectedDate && selectedDayEvents.length === 0 && <EmptyState message="Nenhum evento neste dia." />}
              <ul className="divide-y divide-linha bg-white">
                {selectedDayEvents.map((ev) => {
                  const isHoliday = ev.type === 'feriado';
                  const color = categoryColor(ev.category_id);
                  const { text } = categoryTint(color);
                  return (
                    <li key={ev.id}>
                      <button
                        type="button"
                        onClick={() => setModal({ event: ev })}
                        className="flex w-full flex-col gap-1 px-4 py-3 text-left transition-[background-color,transform] duration-200 ease-standard active:scale-[0.98] active:bg-fundo active:duration-100"
                      >
                        <span className="font-medium text-noite">{ev.title}</span>
                        <span className="flex items-center gap-2 text-xs text-texto-suave">
                          <span className="flex items-center gap-1" style={{ color: isHoliday ? text : undefined }}>
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                            {categories.find((c) => c.id === ev.category_id)?.name ?? 'Sem categoria'}
                          </span>
                          {ev.start_time && <span>{ev.start_time.slice(0, 5)}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {editable && selectedDate && (
              <div className="sticky bottom-0 border-t border-linha bg-white px-4 py-3">
                <Button variant="primary" className="w-full" onClick={() => openDayCreate(selectedDate)}>
                  <IconPlus width={18} height={18} />
                  Novo evento em {formatShort(selectedDate)}
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {modal && (
        <EventModal event={modal.event} initialDate={modal.date} onClose={() => setModal(null)} onSaved={reload} />
      )}
    </div>
  );
}
