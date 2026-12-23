import { supabase } from '../supabaseClient';
import type { Member } from '../../types/database';

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await supabase.from('members').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function approveMember(userId: string): Promise<void> {
  const { error } = await supabase.from('members').update({ role: 'usuario', status: 'aprovado' }).eq('user_id', userId);
  if (error) throw error;
}

export async function removeMember(userId: string): Promise<void> {
  const { error } = await supabase.from('members').delete().eq('user_id', userId);
  if (error) throw error;
}
