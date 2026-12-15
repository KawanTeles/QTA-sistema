import { supabase } from '../supabaseClient';
import type { CalendarSettings } from '../../types/database';

export async function getSettings(): Promise<CalendarSettings> {
  const { data, error } = await supabase.from('calendar_settings').select('*').eq('id', true).single();
  if (error) throw error;
  return data;
}

export async function updateSettings(changes: Partial<Pick<CalendarSettings, 'name' | 'year' | 'pdf_header_text'>>): Promise<void> {
  const { error } = await supabase.from('calendar_settings').update(changes).eq('id', true);
  if (error) throw error;
}
