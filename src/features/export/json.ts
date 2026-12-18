import type { EventWithRelations } from '../../lib/api/events';
import type { CalendarSettings, Category, Responsible } from '../../types/database';
import { downloadText } from '../../lib/download';

export function exportJSON(
  settings: CalendarSettings | null,
  categories: Category[],
  responsibles: Responsible[],
  events: EventWithRelations[],
  filename = 'qta-backup.json'
) {
  const payload = {
    exported_at: new Date().toISOString(),
    settings,
    categories,
    responsibles,
    events,
  };
  downloadText(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8');
}
