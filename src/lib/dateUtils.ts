export const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function toISODate(year: number, month0: number, day: number) {
  return `${year}-${pad2(month0 + 1)}-${pad2(day)}`;
}

export function todayISO() {
  const d = new Date();
  return toISODate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function formatShort(iso: string) {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

export function formatRange(startISO: string, endISO: string) {
  if (startISO === endISO) return formatShort(startISO);
  return `${formatShort(startISO)} a ${formatShort(endISO)}`;
}

/** Matriz de semanas (domingo-sábado) cobrindo o mês, com dias de meses vizinhos preenchidos. */
export function buildMonthMatrix(year: number, month0: number): { iso: string; inMonth: boolean; day: number }[][] {
  const firstWeekday = new Date(year, month0, 1).getDay();
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month0, 0).getDate();

  const cells: { iso: string; inMonth: boolean; day: number }[] = [];

  for (let i = firstWeekday - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const m = month0 === 0 ? 11 : month0 - 1;
    const y = month0 === 0 ? year - 1 : year;
    cells.push({ iso: toISODate(y, m, day), inMonth: false, day });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ iso: toISODate(year, month0, day), inMonth: true, day });
  }
  while (cells.length % 7 !== 0 || cells.length < 42) {
    const last = cells[cells.length - 1];
    const [y, m, d] = last.iso.split('-').map(Number);
    const next = new Date(y, m - 1, d + 1);
    cells.push({ iso: toISODate(next.getFullYear(), next.getMonth(), next.getDate()), inMonth: false, day: next.getDate() });
    if (cells.length >= 42) break;
  }

  const weeks: { iso: string; inMonth: boolean; day: number }[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function eventCoversDate(ev: { start_date: string; end_date: string }, iso: string) {
  return ev.start_date <= iso && iso <= ev.end_date;
}

export function addDaysISO(iso: string, n: number) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return toISODate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}
