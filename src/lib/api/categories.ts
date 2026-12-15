import { supabase } from '../supabaseClient';
import type { Category } from '../../types/database';

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').order('sort_order', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createCategory(name: string, color: string, sortOrder: number): Promise<void> {
  const { error } = await supabase.from('categories').insert({ name, color, sort_order: sortOrder });
  if (error) throw error;
}

export async function updateCategory(id: string, changes: Partial<Pick<Category, 'name' | 'color' | 'sort_order'>>): Promise<void> {
  const { error } = await supabase.from('categories').update(changes).eq('id', id);
  if (error) throw error;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}
