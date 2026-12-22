/**
 * Etapa 2 da zeragem de eventos: limpeza. DESTRUTIVO E IRREVERSÍVEL.
 * Apaga TODAS as linhas de public.events (e, por ON DELETE CASCADE,
 * public.event_responsibles). Não toca em nenhuma outra tabela.
 *
 * A exclusão é um único DELETE no Postgres (uma transação implícita só
 * dele), via REST com a service role key — nunca rodar no frontend.
 *
 * Só roda depois que a Etapa 1 (scripts/backup-and-count.ts) já gerou o
 * backup em backups/ e o usuário escreveu "confirmo".
 *
 * Uso: npx tsx scripts/clear-events.ts
 * Requer SUPABASE_URL (ou VITE_SUPABASE_URL) e SUPABASE_SERVICE_ROLE_KEY no .env.
 */
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

async function main() {
  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env antes de rodar.');
    process.exit(1);
  }
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

  async function count(table: string) {
    const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
    if (error) throw new Error(`Erro contando ${table}: ${error.message}`);
    return count ?? 0;
  }

  const before = {
    events: await count('events'),
    event_responsibles: await count('event_responsibles'),
    categories: await count('categories'),
    responsibles: await count('responsibles'),
    members: await count('members'),
    share_links: await count('share_links'),
    calendar_settings: await count('calendar_settings'),
  };
  console.log('\n=== Antes da limpeza ===');
  console.table(before);

  // DELETE sem WHERE não é aceito pelo PostgREST; "id is not null" é sempre
  // verdadeiro (id é PK not-null), então isto apaga todas as linhas de
  // events num único statement. event_responsibles esvazia junto via
  // ON DELETE CASCADE (0001_init.sql), na mesma transação implícita do DELETE.
  const { error: deleteError } = await supabase.from('events').delete().not('id', 'is', null);
  if (deleteError) {
    throw new Error(`Erro na limpeza: ${deleteError.message}`);
  }

  const after = {
    events: await count('events'),
    event_responsibles: await count('event_responsibles'),
    categories: await count('categories'),
    responsibles: await count('responsibles'),
    members: await count('members'),
    share_links: await count('share_links'),
    calendar_settings: await count('calendar_settings'),
  };
  console.log('\n=== Depois da limpeza ===');
  console.table(after);

  const outOfScopeChanged = (
    ['categories', 'responsibles', 'members', 'share_links', 'calendar_settings'] as const
  ).filter((t) => before[t] !== after[t]);

  if (after.events !== 0 || after.event_responsibles !== 0) {
    throw new Error('FALHA: events ou event_responsibles não zeraram.');
  }
  if (outOfScopeChanged.length > 0) {
    throw new Error(`FALHA: tabelas fora de escopo mudaram: ${outOfScopeChanged.join(', ')}`);
  }

  console.log('\nLimpeza concluída: events e event_responsibles zerados. Nenhuma outra tabela foi alterada.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
