// Edge Function: valida o token de um link público e devolve só os dados
// necessários para exibir o calendário em modo leitura — sem e-mails, sem
// dados de membros. Roda com a service role, então as tabelas protegidas
// por RLS continuam seguras mesmo que o token seja inválido.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS });
  }

  const url = new URL(req.url);
  const token = url.searchParams.get('token');

  if (!token) {
    return json({ error: 'Token ausente.' }, 400);
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: link, error: linkError } = await supabase
    .from('share_links')
    .select('id, token, owner_id, revoked_at, filter_category_id, filter_responsible_id, label')
    .eq('token', token)
    .maybeSingle();

  if (linkError || !link || link.revoked_at) {
    return json({ error: 'Link inválido ou revogado.' }, 404);
  }

  // Cada link só pode devolver os dados do dono DELE — nunca de outra conta.
  const ownerId = link.owner_id;

  const { data: settings } = await supabase
    .from('calendar_settings')
    .select('name, year, pdf_header_text')
    .eq('owner_id', ownerId)
    .maybeSingle();

  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, color, sort_order')
    .eq('owner_id', ownerId)
    .order('sort_order');
  const { data: responsibles } = await supabase
    .from('responsibles')
    .select('id, name')
    .eq('owner_id', ownerId)
    .order('name');

  let eventsQuery = supabase
    .from('events')
    .select('id, title, start_date, end_date, start_time, location, category_id, notes, type, event_responsibles(responsible_id)')
    .eq('owner_id', ownerId)
    .order('start_date');

  if (link.filter_category_id) {
    eventsQuery = eventsQuery.eq('category_id', link.filter_category_id);
  }

  const { data: rawEvents } = await eventsQuery;

  let events = (rawEvents ?? []).map((e) => ({
    id: e.id,
    title: e.title,
    start_date: e.start_date,
    end_date: e.end_date,
    start_time: e.start_time,
    location: e.location,
    category_id: e.category_id,
    notes: e.notes,
    type: e.type,
    responsible_ids: (e.event_responsibles as { responsible_id: string }[]).map((r) => r.responsible_id),
  }));

  if (link.filter_responsible_id) {
    events = events.filter((e) => e.responsible_ids.includes(link.filter_responsible_id as string));
  }

  return json({
    label: link.label,
    settings,
    categories,
    responsibles,
    events,
  });
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}
