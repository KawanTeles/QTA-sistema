import type { EventWithRelations } from '../../lib/api/events';
import type { Category, Responsible } from '../../types/database';

export interface ExportEvent {
  title: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  location: string | null;
  category_name: string;
  responsible_names: string;
  notes: string | null;
  is_holiday: boolean;
}

export function buildExportEvents(
  events: EventWithRelations[],
  categories: Category[],
  responsibles: Responsible[],
  includeHolidays: boolean
): ExportEvent[] {
  const catById = new Map(categories.map((c) => [c.id, c.name]));
  const respById = new Map(responsibles.map((r) => [r.id, r.name]));

  return events
    .filter((ev) => includeHolidays || ev.type !== 'feriado')
    .map((ev) => ({
      title: ev.title,
      start_date: ev.start_date,
      end_date: ev.end_date,
      start_time: ev.start_time,
      location: ev.location,
      category_name: (ev.category_id && catById.get(ev.category_id)) || '',
      responsible_names: ev.responsible_ids.map((id) => respById.get(id)).filter(Boolean).join(', '),
      notes: ev.notes,
      is_holiday: ev.type === 'feriado',
    }))
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.title.localeCompare(b.title));
}
