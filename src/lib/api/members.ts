import { supabase } from '../supabaseClient';
import type { Member, Role } from '../../types/database';

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await supabase.from('members').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function updateMemberRole(userId: string, role: Role): Promise<void> {
  const { error } = await supabase.from('members').update({ role }).eq('user_id', userId);
  if (error) throw error;
}

export async function approveMember(userId: string, role: Role): Promise<void> {
  const { error } = await supabase.from('members').update({ role, status: 'aprovado' }).eq('user_id', userId);
  if (error) throw error;
}

export async function removeMember(userId: string): Promise<void> {
  const { error } = await supabase.from('members').delete().eq('user_id', userId);
  if (error) throw error;
}

export async function createMemberWithPassword(email: string, password: string, role: Role): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>('admin-create-member', {
    body: { email, password, role },
    headers: { Authorization: `Bearer ${sessionData.session?.access_token ?? ''}` },
  });
  if (error || data?.error) {
    throw new Error(data?.error ?? error?.message ?? 'Não foi possível criar a conta.');
  }
}
