import { supabase } from '../supabaseClient';
import type { Member } from '../../types/database';

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await supabase.from('members').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function countPendingMembers(): Promise<number> {
  const { count, error } = await supabase.from('members').select('*', { count: 'exact', head: true }).eq('status', 'pendente');
  if (error) throw error;
  return count ?? 0;
}

// Aprovar e desbloquear têm o mesmo efeito: a conta passa a acessar o
// próprio QTA (criado automaticamente no servidor, se ainda não existir).
export async function approveMember(userId: string): Promise<void> {
  const { error } = await supabase.from('members').update({ role: 'usuario', status: 'aprovado' }).eq('user_id', userId);
  if (error) throw error;
}

export async function rejectMember(userId: string): Promise<void> {
  const { error } = await supabase.from('members').update({ status: 'recusado' }).eq('user_id', userId);
  if (error) throw error;
}

export async function blockMember(userId: string): Promise<void> {
  const { error } = await supabase.from('members').update({ status: 'bloqueado' }).eq('user_id', userId);
  if (error) throw error;
}
