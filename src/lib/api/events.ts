import { supabase } from '../supabaseClient';
import type { EventType } from '../../types/database';

export interface EventWithRelations {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  location: string | null;
  category_id: string | null;
  notes: string | null;
  type: EventType;
  responsible_ids: string[];
}

interface RawRow {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  location: string | null;
  category_id: string | null;
  notes: string | null;
  type: EventType;
  event_responsibles: { responsible_id: string }[];
}

const SELECT = 'id, title, start_date, end_date, start_time, location, category_id, notes, type, event_responsibles(responsible_id)';

function mapRow(row: RawRow): EventWithRelations {
  return {
    id: row.id,
    title: row.title,
    start_date: row.start_date,
    end_date: row.end_date,
    start_time: row.start_time,
    location: row.location,
    category_id: row.category_id,
    notes: row.notes,
    type: row.type,
    responsible_ids: row.event_responsibles?.map((r) => r.responsible_id) ?? [],
  };
}

export async function listEventsInRange(startISO: string, endISO: string): Promise<EventWithRelations[]> {
  const { data, error } = await supabase
    .from('events')
    .select(SELECT)
    .lte('start_date', endISO)
    .gte('end_date', startISO)
    .order('start_date', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as RawRow[]).map(mapRow);
}

export async function listAllEvents(): Promise<EventWithRelations[]> {
  const { data, error } = await supabase.from('events').select(SELECT).order('start_date', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as RawRow[]).map(mapRow);
}

export interface EventInput {
  title: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  location: string | null;
  category_id: string | null;
  notes: string | null;
  type: EventType;
  responsible_ids: string[];
}

export async function createEvent(input: EventInput): Promise<string> {
  const { data, error } = await supabase
    .from('events')
    .insert({
      title: input.title,
      start_date: input.start_date,
      end_date: input.end_date,
      start_time: input.start_time,
      location: input.location,
      category_id: input.category_id,
      notes: input.notes,
      type: input.type,
    })
    .select('id')
    .single();
  if (error) throw error;
  await syncResponsibles(data.id, input.responsible_ids);
  return data.id;
}

export async function updateEvent(id: string, input: EventInput): Promise<void> {
  const { error } = await supabase
    .from('events')
    .update({
      title: input.title,
      start_date: input.start_date,
      end_date: input.end_date,
      start_time: input.start_time,
      location: input.location,
      category_id: input.category_id,
      notes: input.notes,
      type: input.type,
    })
    .eq('id', id);
  if (error) throw error;
  await syncResponsibles(id, input.responsible_ids);
}

async function syncResponsibles(eventId: string, responsibleIds: string[]) {
  const { error: delError } = await supabase.from('event_responsibles').delete().eq('event_id', eventId);
  if (delError) throw delError;
  if (responsibleIds.length === 0) return;
  const { error: insError } = await supabase
    .from('event_responsibles')
    .insert(responsibleIds.map((responsible_id) => ({ event_id: eventId, responsible_id })));
  if (insError) throw insError;
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw error;
}
