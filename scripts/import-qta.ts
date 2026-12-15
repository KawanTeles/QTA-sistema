/**
 * Importa referencia/QTA_para_2027.xlsx para o Supabase.
 * Idempotente: roda quantas vezes for preciso sem duplicar eventos
 * (verifica título + data início + data fim antes de inserir).
 *
 * Uso: npm run import:qta
 * Requer SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env (chave de serviço,
 * nunca usada no frontend).
 */
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.resolve(__dirname, '../referencia/QTA_para_2027.xlsx');
const YEAR = 2027;
const COLS = ['B', 'C', 'D', 'E', 'F', 'G', 'H'];

// Lista fechada dos textos que correspondem a feriados/datas comemorativas,
// conforme o relatório da Etapa 1 (validado com o usuário). Tudo que não
// estiver aqui entra como atividade/"Outros". Comparação exata (case/trim).
const HOLIDAY_TEXTS = new Set([
  'Ano novo', 'Carnaval', 'Semana Santa', 'Sexta-feira santa', 'Sábado de Aleluia',
  'Pascoa', 'Tiradentes', 'Dia do trabalhador', 'Dia das mães', 'Corpus Christi',
  'São João', 'São Pedro', 'Dia dos pais', 'Independencia do Brasil',
  'Emancipação politica de Alagoas', 'Nossa senhora Aparecida',
  'Proclamação da republica', 'Consciencia negra', 'Padroeira de Maceió', 'Natal',
  'Nossa senhora dos prazeres - Congresso MJ', 'Finados - Projeto Balsamo',
]);

// Anotações conhecidas (ver relatório da Etapa 1). O item de fevereiro/março
// é ambíguo — assumimos fevereiro por ora e marcamos como suspeito.
const NOTE_EVENTS: { title: string; date: string; suspect?: string }[] = [
  { title: 'Treinamento MM e Recepção', date: `${YEAR}-01-24` },
  {
    title: 'Pesquisa da Associação geral e DSA',
    date: `${YEAR}-02-13`,
    suspect: 'Data pode ser fevereiro ou março — confirmar com o usuário (ver relatório Etapa 1, item d.3).',
  },
  {
    title: 'Encontro EDFM',
    date: `${YEAR}-02-21`,
    suspect: 'Data pode ser fevereiro ou março — confirmar com o usuário (ver relatório Etapa 1, item d.3).',
  },
  { title: 'Celebração Missionária', date: `${YEAR}-03-27` },
];

interface RawEvent {
  text: string;
  start: string;
  end: string;
}

function cellValue(ws: ExcelJS.Worksheet, addr: string): { isDate: boolean; date?: Date; text?: string | null } {
  const cell = ws.getCell(addr);
  let v: unknown = cell.value;
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    const obj = v as { result?: unknown; richText?: { text: string }[] };
    if (obj.result !== undefined) v = obj.result;
    else if (obj.richText) v = obj.richText.map((rt) => rt.text).join('');
  }
  if (v instanceof Date) return { isDate: true, date: v };
  if (typeof v === 'string') {
    const s = v.trim();
    return { isDate: false, text: s.length ? s : null };
  }
  if (typeof v === 'number') return { isDate: false, text: String(v) };
  return { isDate: false, text: null };
}

function toISO(d: Date) {
  return d.toISOString().slice(0, 10);
}

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

async function extractEvents(): Promise<{ events: RawEvent[]; suspects: string[] }> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(FILE);
  const ws = wb.getWorksheet('Calendário');
  if (!ws) throw new Error('Aba "Calendário" não encontrada no xlsx.');

  const dateToTexts = new Map<string, Set<string>>();

  for (let m = 0; m < 12; m++) {
    const row0 = 2 + m * 16;
    for (let k = 0; k < 6; k++) {
      const dateRow = row0 + 3 + 2 * k;
      const eventRow = dateRow + 1;
      for (const col of COLS) {
        const dCell = cellValue(ws, `${col}${dateRow}`);
        const eCell = cellValue(ws, `${col}${eventRow}`);
        if (dCell.isDate && dCell.date) {
          const iso = toISO(dCell.date);
          if (eCell.text) {
            if (!dateToTexts.has(iso)) dateToTexts.set(iso, new Set());
            dateToTexts.get(iso)!.add(eCell.text);
          }
        }
      }
    }
  }

  const textToDates = new Map<string, string[]>();
  for (const [iso, texts] of dateToTexts.entries()) {
    if (iso < `${YEAR}-01-01` || iso > `${YEAR}-12-31`) continue;
    for (const t of texts) {
      if (!textToDates.has(t)) textToDates.set(t, []);
      textToDates.get(t)!.push(iso);
    }
  }

  const events: RawEvent[] = [];
  for (const [text, dates] of textToDates.entries()) {
    const sorted = [...dates].sort();
    let runStart = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i <= sorted.length; i++) {
      const cur = sorted[i];
      if (cur && cur === addDays(prev, 1)) {
        prev = cur;
        continue;
      }
      events.push({ text, start: runStart, end: prev });
      if (cur) {
        runStart = cur;
        prev = cur;
      }
    }
  }

  const suspects: string[] = [];
  for (const e of events) {
    if (/\+| - /.test(e.text)) {
      suspects.push(
        `Célula com possível combinação de 2 itens: "${e.text}" (${e.start}${e.start !== e.end ? ' a ' + e.end : ''}) — importado como um único evento.`
      );
    }
  }
  if (events.some((e) => e.text === 'Missão Calebe' && e.end === `${YEAR}-01-08`)) {
    suspects.push(
      'Missão Calebe tem uma interrupção em 2027-01-09 (dia da "Reunião dos líderes") — importado como dois eventos separados (02–08/01 e 10–31/01).'
    );
  }

  for (const n of NOTE_EVENTS) {
    events.push({ text: n.title, start: n.date, end: n.date });
    if (n.suspect) suspects.push(`Anotação "${n.title}" (${n.date}): ${n.suspect}`);
  }

  return { events, suspects };
}

async function main() {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env antes de importar.');
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey);

  const { data: categories, error: catError } = await supabase
    .from('categories')
    .select('id, name');
  if (catError) throw catError;

  const feriadoCat = categories?.find((c) => c.name === 'Feriado/data comemorativa');
  const outrosCat = categories?.find((c) => c.name === 'Outros');
  if (!feriadoCat || !outrosCat) {
    console.error('Categorias "Feriado/data comemorativa" e "Outros" precisam existir (rode as migrações primeiro).');
    process.exit(1);
  }

  const { events, suspects } = await extractEvents();

  let inserted = 0;
  let skipped = 0;

  for (const ev of events) {
    const { data: existing, error: selError } = await supabase
      .from('events')
      .select('id')
      .eq('title', ev.text)
      .eq('start_date', ev.start)
      .eq('end_date', ev.end)
      .maybeSingle();
    if (selError) throw selError;

    if (existing) {
      skipped++;
      continue;
    }

    const isHoliday = HOLIDAY_TEXTS.has(ev.text);
    const { error: insError } = await supabase.from('events').insert({
      title: ev.text,
      start_date: ev.start,
      end_date: ev.end,
      type: isHoliday ? 'feriado' : 'atividade',
      category_id: isHoliday ? feriadoCat.id : outrosCat.id,
    });
    if (insError) throw insError;
    inserted++;
  }

  console.log('=== Importação concluída ===');
  console.log(`Eventos no arquivo (após unir períodos): ${events.length}`);
  console.log(`Inseridos agora: ${inserted}`);
  console.log(`Já existiam (ignorados): ${skipped}`);

  if (suspects.length) {
    console.log('\n=== Itens suspeitos para revisão ===');
    suspects.forEach((s) => console.log('- ' + s));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
