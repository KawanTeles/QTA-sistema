import { supabase } from '../supabaseClient';
import type { Responsible } from '../../types/database';

export async function listResponsibles(): Promise<Responsible[]> {
  const { data, error } = await supabase.from('responsibles').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createResponsible(name: string): Promise<Responsible> {
  const { data, error } = await supabase.from('responsibles').insert({ name }).select('*').single();
  if (error) throw error;
  return data;
}

export async function renameResponsible(id: string, name: string): Promise<void> {
  const { error } = await supabase.from('responsibles').update({ name }).eq('id', id);
  if (error) throw error;
}

export async function deleteResponsible(id: string): Promise<void> {
  const { error } = await supabase.from('responsibles').delete().eq('id', id);
  if (error) throw error;
}
