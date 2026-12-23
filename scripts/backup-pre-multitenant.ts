/**
 * Backup completo pré-migração multi-tenant (Etapa 2, passo 1). SOMENTE
 * LEITURA. Exporta todas as tabelas que serão alteradas (events,
 * event_responsibles, categories, responsibles, calendar_settings,
 * share_links, members) em JSON e CSV para backups/, com contagens
 * verificadas antes e depois de escrever.
 *
 * Uso: npx tsx scripts/backup-pre-multitenant.ts
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_DIR = path.resolve(__dirname, '../backups');

const TABLES = ['events', 'event_responsibles', 'categories', 'responsibles', 'calendar_settings', 'share_links', 'members'] as const;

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
  for (const row of rows) lines.push(headers.map((h) => csvEscape(row[h])).join(','));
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

  async function fetchAll(table: string) {
    const pageSize = 1000;
    let from = 0;
    const all: Record<string, unknown>[] = [];
    for (;;) {
      const { data, error } = await supabase.from(table).select('*').range(from, from + pageSize - 1);
      if (error) throw new Error(`Erro buscando ${table}: ${error.message}`);
      if (!data || data.length === 0) break;
      all.push(...(data as unknown as Record<string, unknown>[]));
      if (data.length < pageSize) break;
      from += pageSize;
    }
    return all;
  }

  const counts: Record<string, number> = {};
  const data: Record<string, Record<string, unknown>[]> = {};
  for (const t of TABLES) {
    data[t] = await fetchAll(t);
    counts[t] = data[t].length;
  }

  console.log('\n=== Contagens (produção) ===');
  console.table(counts);

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const now = new Date();
  const stamp = now.toISOString().replace(/[:T]/g, '-').slice(0, 16);
  const base = `qta-pre-multitenant-${stamp}`;

  const jsonPath = path.join(BACKUP_DIR, `${base}.json`);
  fs.writeFileSync(
    jsonPath,
    JSON.stringify({ exported_at: now.toISOString(), purpose: 'Backup pré-migração multi-tenant (Etapa 2)', counts, ...data }, null, 2),
    'utf-8',
  );

  const csvPaths: string[] = [];
  for (const t of TABLES) {
    const p = path.join(BACKUP_DIR, `${base}-${t}.csv`);
    fs.writeFileSync(p, toCSV(data[t]), 'utf-8');
    csvPaths.push(p);
  }

  // Verificação: reabre e confere contagens.
  const reread = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
  let ok = true;
  for (const t of TABLES) {
    const match = reread[t].length === counts[t];
    if (!match) ok = false;
    console.log(`${t}: arquivo=${reread[t].length} esperado=${counts[t]} ${match ? 'OK' : 'DIVERGENTE'}`);
  }
  if (!ok) throw new Error('Verificação falhou: contagem no arquivo não bate com o banco.');

  console.log(`\nBackup OK:\n  ${jsonPath}\n  ${csvPaths.join('\n  ')}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
