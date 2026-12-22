import { useState, type ReactNode } from 'react';
import { useEvents } from '../lib/eventsStore';
import { useReferenceData } from '../lib/referenceData';
import { useSettings } from '../lib/settingsStore';
import { useToast } from '../components/Toast';
import { Button } from '../components/Button';
import { PageHeader } from '../components/PageHeader';
import { buildExportEvents } from '../features/export/shared';
import { exportCSV } from '../features/export/csv';
import { exportJSON } from '../features/export/json';
import { exportXLSX } from '../features/export/xlsx';
import { exportICS } from '../features/export/ics';
import { exportPDFList } from '../features/export/pdfList';
import { exportPDFCalendar } from '../features/export/pdfCalendar';
import { IconFileText, IconGrid, IconMonth, IconArchive } from '../components/icons';

interface Option {
  id: string;
  label: string;
  description: string;
  icon: ReactNode;
  run: () => void;
}

interface Group {
  title: string;
  options: Option[];
}

export default function Baixar() {
  const { events } = useEvents();
  const { categories, responsibles } = useReferenceData();
  const { settings } = useSettings();
  const toast = useToast();
  const [includeHolidays, setIncludeHolidays] = useState(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const year = settings?.year ?? new Date().getFullYear();
  const headerText = settings?.pdf_header_text ?? 'QTA';
  const calendarName = settings?.name ?? 'QTA';

  function withExports(id: string, fn: (exp: ReturnType<typeof buildExportEvents>) => void) {
    setLoadingId(id);
    // Deixa o navegador pintar o estado "Baixando..." antes do trabalho síncrono de gerar o arquivo.
    requestAnimationFrame(() => {
      try {
        const exp = buildExportEvents(events, categories, responsibles, includeHolidays);
        fn(exp);
        toast('Arquivo baixado.');
      } catch {
        toast('Não foi possível gerar o arquivo.', 'error');
      } finally {
        setLoadingId(null);
      }
    });
  }

  function runSimple(id: string, fn: () => void) {
    setLoadingId(id);
    requestAnimationFrame(() => {
      try {
        fn();
        toast('Arquivo baixado.');
      } catch {
        toast('Não foi possível gerar o arquivo.', 'error');
      } finally {
        setLoadingId(null);
      }
    });
  }

  const groups: Group[] = [
    {
      title: 'Para imprimir ou enviar',
      options: [
        {
          id: 'pdf-calendario',
          label: 'PDF do calendário',
          description: 'Uma página A4 por mês, no formato de grade.',
          icon: <IconMonth width={20} height={20} />,
          run: () =>
            withExports('pdf-calendario', (exp) => {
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
          label: 'PDF em lista',
          description: 'Todos os eventos em formato de lista, agrupados por mês.',
          icon: <IconFileText width={20} height={20} />,
          run: () => withExports('pdf-lista', (exp) => exportPDFList(exp, headerText, year, `${calendarName} - lista.pdf`)),
        },
      ],
    },
    {
      title: 'Para planilha',
      options: [
        {
          id: 'xlsx',
          label: 'Excel (XLSX)',
          description: 'Uma linha por evento, com todos os campos.',
          icon: <IconGrid width={20} height={20} />,
          run: () => withExports('xlsx', (exp) => exportXLSX(exp, `${calendarName}.xlsx`)),
        },
        {
          id: 'csv',
          label: 'CSV',
          description: 'Para abrir em planilhas (Excel, Google Sheets).',
          icon: <IconGrid width={20} height={20} />,
          run: () => withExports('csv', (exp) => exportCSV(exp, `${calendarName}.csv`)),
        },
      ],
    },
    {
      title: 'Para a agenda do celular',
      options: [
        {
          id: 'ics',
          label: 'ICS (Google/Apple/Outlook)',
          description: 'Importe os eventos direto na sua agenda pessoal.',
          icon: <IconMonth width={20} height={20} />,
          run: () => withExports('ics', (exp) => exportICS(exp, calendarName, `${calendarName}.ics`)),
        },
      ],
    },
    {
      title: 'Cópia de segurança',
      options: [
        {
          id: 'json',
          label: 'JSON (backup completo)',
          description: 'Tudo: eventos, categorias e responsáveis.',
          icon: <IconArchive width={20} height={20} />,
          run: () => runSimple('json', () => exportJSON(settings, categories, responsibles, events, `${calendarName} - backup.json`)),
        },
      ],
    },
  ];

  return (
    <div className="min-h-full">
      <PageHeader title="Baixar" description="Exporte o calendário em diferentes formatos." />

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

      {groups.map((group) => (
        <div key={group.title} className="mb-2">
          <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-texto-suave">{group.title}</p>
          <ul className="divide-y divide-linha border-y border-linha bg-white">
            {group.options.map((opt) => (
              <li key={opt.id} className="flex items-center justify-between gap-3 px-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="shrink-0 text-texto-suave">{opt.icon}</span>
                  <div className="min-w-0">
                    <p className="font-medium text-noite">{opt.label}</p>
                    <p className="text-sm text-texto-suave">{opt.description}</p>
                  </div>
                </div>
                <Button variant="secondary" className="shrink-0" onClick={opt.run} disabled={loadingId === opt.id}>
                  {loadingId === opt.id ? 'Baixando...' : 'Baixar'}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
