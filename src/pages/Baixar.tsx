import { useState } from 'react';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useToast } from '../components/Toast';
import { buildExportEvents } from '../features/export/shared';
import { exportCSV } from '../features/export/csv';
import { exportJSON } from '../features/export/json';
import { exportXLSX } from '../features/export/xlsx';
import { exportICS } from '../features/export/ics';
import { exportPDFList } from '../features/export/pdfList';
import { exportPDFCalendar } from '../features/export/pdfCalendar';

interface Option {
  id: string;
  label: string;
  description: string;
  run: () => void;
}

export default function Baixar() {
  const { events } = useEvents();
  const { categories, responsibles } = useReferenceData();
  const { settings } = useSettings();
  const toast = useToast();
  const [includeHolidays, setIncludeHolidays] = useState(true);

  const year = settings?.year ?? new Date().getFullYear();
  const headerText = settings?.pdf_header_text ?? 'QTA';
  const calendarName = settings?.name ?? 'QTA';

  function withExports(fn: (exp: ReturnType<typeof buildExportEvents>) => void) {
    try {
      const exp = buildExportEvents(events, categories, responsibles, includeHolidays);
      fn(exp);
      toast('Download iniciado.');
    } catch {
      toast('Não foi possível gerar o arquivo.', 'error');
    }
  }

  const options: Option[] = [
    {
      id: 'pdf-calendario',
      label: 'PDF — calendário',
      description: 'Uma página A4 por mês, no formato de grade.',
      run: () =>
        withExports((exp) => {
          const byMonth: typeof exp[] = Array.from({ length: 12 }, () => []);
          for (const ev of exp) {
            const m = Number(ev.start_date.slice(5, 7)) - 1;
            if (m >= 0 && m < 12) byMonth[m].push(ev);
          }
          const colors = new Map(categories.map((c) => [c.name, c.color]));
          exportPDFCalendar(byMonth, colors, headerText, year, `${calendarName}.pdf`);
        }),
    },
    {
      id: 'pdf-lista',
      label: 'PDF — lista',
      description: 'Todos os eventos em formato de lista, agrupados por mês.',
      run: () => withExports((exp) => exportPDFList(exp, headerText, year, `${calendarName} - lista.pdf`)),
    },
    {
      id: 'csv',
      label: 'CSV',
      description: 'Para abrir em planilhas (Excel, Google Sheets).',
      run: () => withExports((exp) => exportCSV(exp, `${calendarName}.csv`)),
    },
    {
      id: 'xlsx',
      label: 'Excel (XLSX)',
      description: 'Uma linha por evento, com todos os campos.',
      run: () => withExports((exp) => exportXLSX(exp, `${calendarName}.xlsx`)),
    },
    {
      id: 'json',
      label: 'JSON (backup completo)',
      description: 'Cópia de segurança com tudo: eventos, categorias e responsáveis.',
      run: () => exportJSON(settings, categories, responsibles, events, `${calendarName} - backup.json`),
    },
    {
      id: 'ics',
      label: 'ICS (Google/Apple/Outlook)',
      description: 'Importe os eventos direto na sua agenda pessoal.',
      run: () => withExports((exp) => exportICS(exp, calendarName, `${calendarName}.ics`)),
    },
  ];

  return (
    <div className="min-h-full">
      <header className="border-b border-linha bg-white px-4 py-4">
        <h1 className="break-words text-xl font-semibold text-noite">Baixar</h1>
        <p className="mt-1 text-sm text-texto-suave">Exporte o calendário em diferentes formatos.</p>
      </header>

      <div className="px-4 py-4">
        <label className="flex items-center gap-2 text-sm text-noite">
          <input
            type="checkbox"
            checked={includeHolidays}
            onChange={(e) => setIncludeHolidays(e.target.checked)}
            className="h-4 w-4"
          />
          Incluir feriados e datas comemorativas
        </label>
      </div>

      <ul className="divide-y divide-linha border-y border-linha bg-white">
        {options.map((opt) => (
          <li key={opt.id}>
            <button type="button" onClick={opt.run} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left">
              <div>
                <p className="font-medium text-noite">{opt.label}</p>
                <p className="text-sm text-texto-suave">{opt.description}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
