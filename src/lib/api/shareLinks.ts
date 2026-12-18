import { supabase } from '../supabaseClient';
import type { ShareLink } from '../../types/database';

export function generateToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function listShareLinks(): Promise<ShareLink[]> {
  const { data, error } = await supabase.from('share_links').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createShareLink(input: {
  label: string | null;
  filter_category_id: string | null;
  filter_responsible_id: string | null;
}): Promise<ShareLink> {
  const token = generateToken();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('share_links')
    .insert({ token, created_by: user?.id ?? null, ...input })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function revokeShareLink(id: string): Promise<void> {
  const { error } = await supabase.from('share_links').update({ revoked_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}
