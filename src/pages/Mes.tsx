import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FilterBar } from '../components/FilterBar';
import { CategoryLegend } from '../components/CategoryLegend';
import { Skeleton, ErrorState, EmptyState } from '../components/States';
import { EventModal } from '../components/EventModal';
import { EventDateBlock } from '../components/EventDateBlock';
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
  weekdayShortOf,
} from '../lib/dateUtils';
import { IconChevronLeft, IconChevronRight, IconPlus, IconGrid, IconMonth, IconClock } from '../components/icons';
import type { EventWithRelations } from '../lib/api/events';

type Cell = { iso: string; inMonth: boolean; day: number };

interface Segment {
  event: EventWithRelations;
  startCol: number;
  span: number;
}

const MAX_LANES = 3;
const MAX_PROXIMOS = 5;
const NEUTRAL_COLOR = '#52605E';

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

function SummaryCard({ icon, iconClass, label, value, subtitle }: { icon: ReactNode; iconClass: string; label: string; value: ReactNode; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-linha bg-white p-4 shadow-sm">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-white ${iconClass}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-texto-suave">{label}</p>
        <p className="truncate text-2xl font-bold leading-tight text-noite">{value}</p>
        {subtitle && <p className="truncate text-xs text-texto-suave">{subtitle}</p>}
      </div>
    </div>
  );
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
    return categories.find((c) => c.id === id)?.color ?? NEUTRAL_COLOR;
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

  // Cartões de resumo: sempre sobre o total real (não afetado pelos filtros ativos).
  const eventosNoAno = events.length;
  const monthInIsos = matrix.flat().filter((c) => c.inMonth).map((c) => c.iso);
  const monthStartIso = monthInIsos[0];
  const monthEndIso = monthInIsos[monthInIsos.length - 1];
  const eventosNesteMes = events.filter((ev) => ev.start_date <= monthEndIso && ev.end_date >= monthStartIso).length;
  const proximoGeral = useMemo(
    () =>
      events
        .filter((ev) => ev.end_date >= today)
        .sort((a, b) => a.start_date.localeCompare(b.start_date))[0],
    [events, today],
  );
  function shortDate(iso: string) {
    const [, m, d] = iso.split('-');
    return `${Number(d)} ${MONTH_NAMES[Number(m) - 1].slice(0, 3).toLowerCase()}`;
  }

  // Painel "Próximos eventos" (desktop grande) — respeita os filtros ativos.
  const proximosPainel = useMemo(
    () =>
      filtered
        .filter((ev) => ev.end_date >= today)
        .sort((a, b) => a.start_date.localeCompare(b.start_date))
        .slice(0, MAX_PROXIMOS),
    [filtered, today],
  );

  function dateBlockSecondary(ev: EventWithRelations) {
    if (ev.start_date === ev.end_date) return weekdayShortOf(ev.start_date);
    return `a ${Number(ev.end_date.split('-')[2])}`;
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between rounded-b-xl border-b border-linha bg-noite px-4 py-4 md:rounded-none md:bg-white">
        <button
          type="button"
          onClick={() => changeMonth(-1)}
          aria-label="Mês anterior"
          className="flex h-11 w-11 items-center justify-center rounded-sm text-white transition-colors duration-200 ease-standard hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul md:text-noite md:hover:bg-fundo"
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
          className="flex h-11 w-11 items-center justify-center rounded-sm text-white transition-colors duration-200 ease-standard hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul md:text-noite md:hover:bg-fundo"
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

      {!loading && !error && events.length > 0 && (
        <div className="flex flex-1 flex-col lg:flex-row">
          <div className="min-w-0 flex-1">
            {/* Desktop/tablet: cartões de resumo + grade com faixas contínuas */}
            <div
              key={`desktop-${year}-${month0}`}
              className={`hidden flex-col gap-4 px-4 py-4 md:flex ${direction === 1 ? 'animate-shift-in-right' : 'animate-shift-in-left'}`}
            >
              <div className="grid grid-cols-3 gap-4">
                <SummaryCard icon={<IconGrid width={20} height={20} />} iconClass="bg-azul" label={`Eventos em ${year}`} value={eventosNoAno} subtitle="no ano" />
                <SummaryCard icon={<IconMonth width={20} height={20} />} iconClass="bg-sol" label="Neste mês" value={eventosNesteMes} subtitle={`de ${MONTH_NAMES[month0].toLowerCase()}`} />
                <SummaryCard
                  icon={<IconClock width={20} height={20} />}
                  iconClass="bg-emerald-600"
                  label="Próximo"
                  value={proximoGeral ? shortDate(proximoGeral.start_date) : '—'}
                  subtitle={proximoGeral?.title ?? 'Nenhum evento futuro'}
                />
              </div>

              <div className="overflow-hidden rounded-md border border-linha bg-white shadow-sm" onClick={() => setOpenOverflowIso(null)}>
                <div className="overflow-x-auto">
                  <div className="grid min-w-[700px] grid-cols-7 bg-noite text-center text-xs font-semibold text-sobre-forte">
                    {WEEKDAY_SHORT.map((w, i) => (
                      <div key={i} className="py-2 capitalize">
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
                        className="relative grid min-w-[700px] grid-cols-7 gap-x-px border-b border-linha last:border-b-0"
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
                            const isContinuation = seg.event.start_date < week[0].iso;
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
                                className={`truncate rounded-sm px-1.5 text-left text-[11px] font-medium transition-colors duration-200 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul ${
                                  isHoliday ? 'border-l-2' : ''
                                }`}
                              >
                                {isContinuation ? 'Continua' : seg.event.title}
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
                                  className="text-[10px] font-medium text-texto-suave hover:text-noite focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul"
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
              </div>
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
                        isSelected ? 'bg-sol' : ''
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
                {selectedDate && selectedDayEvents.length === 0 && (
                  <EmptyState variant="dashed" message="Nada marcado para este dia." />
                )}
                <ul className="space-y-2 bg-fundo px-3 pb-3">
                  {selectedDayEvents.map((ev) => {
                    const color = categoryColor(ev.category_id);
                    return (
                      <li key={ev.id}>
                        <button
                          type="button"
                          onClick={() => setModal({ event: ev })}
                          className="flex w-full items-center gap-3 rounded-md border border-linha bg-white p-3 text-left shadow-sm transition-[background-color,transform] duration-200 ease-standard active:scale-[0.98] active:duration-100"
                        >
                          <EventDateBlock color={color} day={Number(ev.start_date.split('-')[2])} secondary={dateBlockSecondary(ev)} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-noite">{ev.title}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-texto-suave">
                              {categories.find((c) => c.id === ev.category_id) && (
                                <span className="flex items-center gap-1">
                                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                                  {categories.find((c) => c.id === ev.category_id)?.name}
                                </span>
                              )}
                              {ev.start_date !== ev.end_date && <span>{formatShort(ev.start_date)} a {formatShort(ev.end_date)}</span>}
                              {ev.start_time && <span>{ev.start_time.slice(0, 5)}</span>}
                            </div>
                          </div>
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
          </div>

          {/* Próximos eventos: só em telas bem largas, ao lado do calendário */}
          <aside className="hidden w-72 shrink-0 border-l border-linha bg-white p-4 lg:block">
            <h2 className="mb-3 text-sm font-semibold text-noite">Próximos eventos</h2>
            {proximosPainel.length === 0 ? (
              <EmptyState variant="dashed" message="Nenhum evento futuro." />
            ) : (
              <ul className="space-y-2">
                {proximosPainel.map((ev) => {
                  const cat = categories.find((c) => c.id === ev.category_id);
                  return (
                    <li key={ev.id}>
                      <button
                        type="button"
                        onClick={() => setModal({ event: ev })}
                        className="flex w-full items-center gap-3 rounded-sm p-2 text-left transition-colors duration-200 ease-standard hover:bg-fundo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azul"
                      >
                        <EventDateBlock
                          color={cat?.color ?? NEUTRAL_COLOR}
                          day={Number(ev.start_date.split('-')[2])}
                          secondary={dateBlockSecondary(ev)}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-noite">{ev.title}</p>
                          {cat && <p className="truncate text-xs text-texto-suave">{cat.name}</p>}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        </div>
      )}

      {modal && (
        <EventModal event={modal.event} initialDate={modal.date} onClose={() => setModal(null)} onSaved={reload} />
      )}
    </div>
  );
}
