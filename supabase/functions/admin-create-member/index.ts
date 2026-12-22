// Edge Function: permite que um administrador já aprovado crie uma conta
// (e-mail + senha) para outra pessoa, já com o papel escolhido. Usa a service
// role para criar o usuário no Auth — por isso roda no servidor, nunca no navegador.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  // supabase.functions.invoke() sempre manda x-client-info; sem isso aqui o
  // preflight falha e o navegador bloqueia a chamada antes de qualquer log.
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ROLES = new Set(['admin', 'editor', 'leitor']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Método não permitido.' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return json({ error: 'Não autenticado.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await caller.auth.getUser();
  if (userError || !userData.user) {
    return json({ error: 'Sessão inválida.' }, 401);
  }

  const admin = createClient(supabaseUrl, serviceKey);

  const { data: callerMember } = await admin
    .from('members')
    .select('role, status')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (!callerMember || callerMember.role !== 'admin' || callerMember.status !== 'aprovado') {
    return json({ error: 'Apenas administradores podem adicionar pessoas.' }, 403);
  }

  let body: { email?: string; password?: string; role?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Corpo da requisição inválido.' }, 400);
  }

  const email = body.email?.trim().toLowerCase();
  const password = body.password ?? '';
  const role = body.role ?? '';

  if (!email || !email.includes('@')) {
    return json({ error: 'E-mail inválido.' }, 400);
  }
  if (password.length < 6) {
    return json({ error: 'A senha precisa ter pelo menos 6 caracteres.' }, 400);
  }
  if (!ROLES.has(role)) {
    return json({ error: 'Papel inválido.' }, 400);
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createError || !created.user) {
    const message = createError?.message ?? '';
    const friendly = message.toLowerCase().includes('already')
      ? 'Já existe uma conta com esse e-mail.'
      : 'Não foi possível criar a conta.';
    return json({ error: friendly }, 400);
  }

  const { error: updateError } = await admin
    .from('members')
    .update({ role, status: 'aprovado', email })
    .eq('user_id', created.user.id);

  if (updateError) {
    return json({ error: 'A conta foi criada, mas não foi possível definir o papel. Ajuste em Membros.' }, 500);
  }

  return json({ ok: true });
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}
