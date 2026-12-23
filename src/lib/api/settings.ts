import { supabase } from '../supabaseClient';
import type { CalendarSettings } from '../../types/database';

// calendar_settings agora tem uma linha por dono (owner_id = chave primária);
// a RLS já restringe a leitura/escrita à linha do usuário autenticado, então
// não precisa (nem pode) filtrar por um id fixo aqui.
export async function getSettings(): Promise<CalendarSettings> {
  const { data, error } = await supabase.from('calendar_settings').select('*').single();
  if (error) throw error;
  return data;
}

export async function updateSettings(changes: Partial<Pick<CalendarSettings, 'name' | 'year' | 'pdf_header_text'>>): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Não autenticado.');
  // PostgREST exige WHERE explícito em update/delete — a RLS já garante que só
  // a própria linha é alcançável, isto só satisfaz essa exigência do cliente.
  const { error } = await supabase.from('calendar_settings').update(changes).eq('owner_id', user.id);
  if (error) throw error;
}
