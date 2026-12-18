import type { ExportEvent } from './shared';
import { addDaysISO } from '../../lib/dateUtils';
import { downloadText } from '../../lib/download';

function escapeICS(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function dateStamp(iso: string) {
  return iso.replace(/-/g, '');
}

export function exportICS(events: ExportEvent[], calendarName: string, filename = 'qta.ics') {
  const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//QTA//QTA Calendar//PT-BR',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeICS(calendarName)}`,
  ];

  events.forEach((ev, i) => {
    const dtEndExclusive = addDaysISO(ev.end_date, 1);
    lines.push(
      'BEGIN:VEVENT',
      `UID:qta-${i}-${dateStamp(ev.start_date)}@qta.local`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${dateStamp(ev.start_date)}`,
      `DTEND;VALUE=DATE:${dateStamp(dtEndExclusive)}`,
      `SUMMARY:${escapeICS(ev.title)}`
    );
    const descParts = [ev.category_name, ev.responsible_names, ev.notes].filter(Boolean);
    if (descParts.length) lines.push(`DESCRIPTION:${escapeICS(descParts.join(' — '))}`);
    if (ev.location) lines.push(`LOCATION:${escapeICS(ev.location)}`);
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  downloadText(lines.join('\r\n'), filename, 'text/calendar;charset=utf-8');
}
