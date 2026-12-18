import type { ExportEvent } from './shared';
import { downloadText } from '../../lib/download';

const HEADERS = ['Data início', 'Data fim', 'Título', 'Categoria', 'Responsáveis', 'Horário', 'Local', 'Observações'];

function csvField(value: string) {
  if (/[",\n;]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportCSV(events: ExportEvent[], filename = 'qta.csv') {
  const lines = [HEADERS.join(';')];
  for (const ev of events) {
    lines.push(
      [
        ev.start_date,
        ev.end_date,
        ev.title,
        ev.category_name,
        ev.responsible_names,
        ev.start_time ?? '',
        ev.location ?? '',
        ev.notes ?? '',
      ]
        .map(csvField)
        .join(';')
    );
  }
  downloadText('﻿' + lines.join('\r\n'), filename, 'text/csv;charset=utf-8');
}
