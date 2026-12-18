export interface PublicEvent {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  start_time: string | null;
  location: string | null;
  category_id: string | null;
  notes: string | null;
  type: 'atividade' | 'feriado';
  responsible_ids: string[];
}

export interface PublicCalendarData {
  label: string | null;
  settings: { name: string; year: number; pdf_header_text: string } | null;
  categories: { id: string; name: string; color: string; sort_order: number }[];
  responsibles: { id: string; name: string }[];
  events: PublicEvent[];
}

export async function fetchPublicCalendar(token: string): Promise<PublicCalendarData> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const res = await fetch(`${url}/functions/v1/public-calendar?token=${encodeURIComponent(token)}`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? 'Não foi possível carregar o calendário.');
  }
  return res.json();
}
