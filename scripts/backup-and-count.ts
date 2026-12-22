/**
 * Etapa 1 da zeragem de eventos: diagnóstico e backup. SOMENTE LEITURA.
 * Não apaga, não altera nada. Conta linhas de todas as tabelas relevantes
 * e exporta events + event_responsibles (e tabelas de apoio, para conferência)
 * em JSON e CSV para backups/.
 *
 * Uso: npx tsx scripts/backup-and-count.ts
 * Requer SUPABASE_URL (ou VITE_SUPABASE_URL) e SUPABASE_SERVICE_ROLE_KEY no .env.
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_DIR = path.resolve(__dirname, '../backups');

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\n]/.test(str)) return '"' + str.replace(/"/g, '""') + '"';
  return str;
}

function toCSV(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(','));
  }
  return lines.join('\n');
}

async function main() {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env antes de rodar.');
    process.exit(1);
  }
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

  async function countTable(table: string, filter?: (q: any) => any) {
    let q = supabase.from(table).select('*', { count: 'exact', head: true });
    if (filter) q = filter(q);
    const { count, error } = await q;
    if (error) throw new Error(`Erro contando ${table}: ${error.message}`);
    return count ?? 0;
  }

  const [
    totalEvents,
    holidayEvents,
    activityEvents,
    eventResponsibles,
    categories,
    responsibles,
    members,
    shareLinks,
    calendarSettings,
  ] = await Promise.all([
    countTable('events'),
    countTable('events', (q) => q.eq('type', 'feriado')),
    countTable('events', (q) => q.eq('type', 'atividade')),
    countTable('event_responsibles'),
    countTable('categories'),
    countTable('responsibles'),
    countTable('members'),
    countTable('share_links'),
    countTable('calendar_settings'),
  ]);

  console.log('\n=== Contagens atuais (produção) ===');
  console.table({
    'events (total)': totalEvents,
    'events (feriado)': holidayEvents,
    'events (atividade)': activityEvents,
    event_responsibles: eventResponsibles,
    categories,
    responsibles,
    members,
    share_links: shareLinks,
    calendar_settings: calendarSettings,
  });

  // Busca completa (paginada) dos dados que serão apagados, para backup.
  async function fetchAll(table: string, select: string, orderCol: string) {
    const pageSize = 1000;
    let from = 0;
    const all: Record<string, unknown>[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from(table)
        .select(select)
        .order(orderCol, { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) throw new Error(`Erro buscando ${table}: ${error.message}`);
      if (!data || data.length === 0) break;
      all.push(...(data as unknown as Record<string, unknown>[]));
      if (data.length < pageSize) break;
      from += pageSize;
    }
    return all;
  }

  const events = await fetchAll('events', '*', 'id');
  const eventResponsiblesRows = await fetchAll('event_responsibles', '*', 'event_id');
  // Tabelas de apoio incluídas só para conferência/contexto no backup (NÃO serão apagadas).
  const categoriesRows = await fetchAll('categories', '*', 'id');
  const responsiblesRows = await fetchAll('responsibles', '*', 'id');

  if (events.length !== totalEvents) {
    throw new Error(`Divergência: contagem de events (${totalEvents}) != linhas buscadas (${events.length})`);
  }
  if (eventResponsiblesRows.length !== eventResponsibles) {
    throw new Error(
      `Divergência: contagem de event_responsibles (${eventResponsibles}) != linhas buscadas (${eventResponsiblesRows.length})`
    );
  }

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const now = new Date();
  const stamp = now.toISOString().replace(/[:T]/g, '-').slice(0, 16); // AAAA-MM-DD-HHMM
  const base = `qta-eventos-${stamp}`;

  const jsonPayload = {
    exported_at: now.toISOString(),
    purpose: 'Backup pré-zeragem de eventos (Etapa 1) — contém apenas tabelas que serão apagadas na Etapa 2, mais categorias/responsáveis para referência cruzada.',
    counts: {
      events: totalEvents,
      events_feriado: holidayEvents,
      events_atividade: activityEvents,
      event_responsibles: eventResponsibles,
      categories,
      responsibles,
      members,
      share_links: shareLinks,
      calendar_settings: calendarSettings,
    },
    events,
    event_responsibles: eventResponsiblesRows,
    categories_reference: categoriesRows,
    responsibles_reference: responsiblesRows,
  };

  const jsonPath = path.join(BACKUP_DIR, `${base}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(jsonPayload, null, 2), 'utf-8');

  const eventsCsvPath = path.join(BACKUP_DIR, `${base}-events.csv`);
  fs.writeFileSync(eventsCsvPath, toCSV(events), 'utf-8');

  const linksCsvPath = path.join(BACKUP_DIR, `${base}-event_responsibles.csv`);
  fs.writeFileSync(linksCsvPath, toCSV(eventResponsiblesRows), 'utf-8');

  // Verificação pós-escrita: reabre os arquivos e confere contagens.
  const reread = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  const rereadEventsCsvLines = fs.readFileSync(eventsCsvPath, 'utf-8').split('\n').filter(Boolean).length;
  const rereadLinksCsvLines = fs.readFileSync(linksCsvPath, 'utf-8').split('\n').filter(Boolean).length;

  console.log('\n=== Verificação dos arquivos de backup ===');
  console.table({
    [`${base}.json → events`]: `${reread.events.length} (esperado ${totalEvents})`,
    [`${base}.json → event_responsibles`]: `${reread.event_responsibles.length} (esperado ${eventResponsibles})`,
    [`${base}-events.csv → linhas`]: `${Math.max(0, rereadEventsCsvLines - 1)} (esperado ${totalEvents}, +1 header se houver linhas)`,
    [`${base}-event_responsibles.csv → linhas`]: `${Math.max(0, rereadLinksCsvLines - 1)} (esperado ${eventResponsibles}, +1 header se houver linhas)`,
  });

  if (reread.events.length !== totalEvents || reread.event_responsibles.length !== eventResponsibles) {
    throw new Error('Verificação falhou: contagem no arquivo JSON não bate com a contagem do banco.');
  }

  console.log(`\nBackup gravado em:\n  ${jsonPath}\n  ${eventsCsvPath}\n  ${linksCsvPath}`);
  console.log('\nNenhum dado foi apagado. Isto é só a Etapa 1 (diagnóstico + backup).');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
