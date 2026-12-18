import * as XLSX from 'xlsx';
import type { ExportEvent } from './shared';

export function exportXLSX(events: ExportEvent[], filename = 'qta.xlsx') {
  const rows = events.map((ev) => ({
    'Data início': ev.start_date,
    'Data fim': ev.end_date,
    Título: ev.title,
    Categoria: ev.category_name,
    Responsáveis: ev.responsible_names,
    Horário: ev.start_time ?? '',
    Local: ev.location ?? '',
    Observações: ev.notes ?? '',
  }));
  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 36 }, { wch: 24 }, { wch: 28 }, { wch: 9 }, { wch: 20 }, { wch: 36 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Eventos');
  XLSX.writeFile(workbook, filename);
}
