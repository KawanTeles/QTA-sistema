-- QTA multi-tenant, parte 2: dono em cada tabela, RLS por dono, seed
-- automático. Requer que 0008_multi_tenant_enums.sql já tenha sido aplicada
-- e commitada antes (usa os valores 'usuario'/'recusado'/'bloqueado').
-- Idempotente onde possível (checa existência antes de criar), mas contém
-- passos de backfill que só fazem sentido rodar uma vez — por isso revisar
-- o plano por completo antes de aplicar em produção. Backup prévio em
-- backups/qta-pre-multitenant-*.json (ver scripts/backup-pre-multitenant.ts).

-- ============================================================================
-- 2. Dono em cada tabela de dados do QTA (nullable -> backfill -> not null).
-- ============================================================================

alter table public.events add column if not exists owner_id uuid references auth.users (id) on delete cascade;
alter table public.categories add column if not exists owner_id uuid references auth.users (id) on delete cascade;
alter table public.responsibles add column if not exists owner_id uuid references auth.users (id) on delete cascade;
alter table public.share_links add column if not exists owner_id uuid references auth.users (id) on delete cascade;

-- Backfill: TODO os dados existentes hoje pertencem à conta do administrador
-- original (decisão do usuário, ver conversa — e-mail usado só para achar o
-- id uma vez, a condição real do UPDATE é por id, não por e-mail).
do $$
declare
  admin_id uuid;
begin
  select user_id into admin_id from public.members where email = 'kawanvictortelesdasilvasilva@gmail.com';
  if admin_id is null then
    raise exception 'Conta administradora não encontrada — abortando backfill de owner_id.';
  end if;

  update public.events set owner_id = admin_id where owner_id is null;
  update public.categories set owner_id = admin_id where owner_id is null;
  update public.responsibles set owner_id = admin_id where owner_id is null;
  update public.share_links set owner_id = admin_id where owner_id is null;
end $$;

alter table public.events alter column owner_id set not null;
alter table public.events alter column owner_id set default auth.uid();

alter table public.categories alter column owner_id set not null;
alter table public.categories alter column owner_id set default auth.uid();

-- "name" era único globalmente (schema de calendário único) — isso impede
-- duas contas de terem uma categoria com o mesmo nome, o que quebraria a
-- criação das categorias padrão para toda conta nova. Único passa a ser
-- por conta.
alter table public.categories drop constraint if exists categories_name_key;
alter table public.categories add constraint categories_owner_name_key unique (owner_id, name);

alter table public.responsibles alter column owner_id set not null;
alter table public.responsibles alter column owner_id set default auth.uid();

alter table public.share_links alter column owner_id set not null;
alter table public.share_links alter column owner_id set default auth.uid();

create index if not exists events_owner_idx on public.events (owner_id);
create index if not exists categories_owner_idx on public.categories (owner_id);
create index if not exists responsibles_owner_idx on public.responsibles (owner_id);
create index if not exists share_links_owner_idx on public.share_links (owner_id);

-- ============================================================================
-- 3. calendar_settings deixa de ser singleton (id boolean) e vira 1 por conta.
-- ============================================================================

alter table public.calendar_settings add column if not exists owner_id uuid references auth.users (id) on delete cascade;

do $$
declare
  admin_id uuid;
begin
  select user_id into admin_id from public.members where email = 'kawanvictortelesdasilvasilva@gmail.com';
  update public.calendar_settings set owner_id = admin_id where id = true and owner_id is null;
end $$;

alter table public.calendar_settings drop constraint if exists calendar_settings_pkey;
alter table public.calendar_settings drop constraint if exists calendar_settings_singleton;
alter table public.calendar_settings alter column owner_id set not null;
alter table public.calendar_settings add primary key (owner_id);
alter table public.calendar_settings drop column if exists id;

-- ============================================================================
-- 4. Seed automático (categorias padrão + "Meu QTA") para conta nova aprovada.
-- ============================================================================

create or replace function public.seed_new_account(target_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.calendar_settings (owner_id, name, year, pdf_header_text)
  values (target_user, 'Meu QTA', 2027, 'Meu QTA')
  on conflict (owner_id) do nothing;

  insert into public.categories (owner_id, name, color, sort_order)
  select target_user, name, color, sort_order
  from (values
    ('Reunião regular',           '#2F6F6B', 1),
    ('Acampamento',               '#3B6E3B', 2),
    ('Especialidade',             '#6B4FA0', 3),
    ('Classe regular',            '#2D5F8A', 4),
    ('Evento e projeto',          '#9C5718', 5),
    ('Atividade espiritual',      '#8A4B6B', 6),
    ('Investidura',               '#1D6A5E', 7),
    ('Evento distrital/regional', '#4A5A8A', 8),
    ('Feriado/data comemorativa', '#A3401F', 9),
    ('Outros',                    '#52605E', 10)
  ) as defaults(name, color, sort_order)
  where not exists (
    select 1 from public.categories c where c.owner_id = target_user
  );
end;
$$;

-- Dispara quando um membro passa a 'aprovado' vindo de qualquer outro status.
create or replace function public.handle_member_approved()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'aprovado' and (old.status is distinct from 'aprovado') then
    perform public.seed_new_account(new.user_id);
  end if;
  return new;
end;
$$;

drop trigger if exists on_member_approved on public.members;
create trigger on_member_approved
  after update on public.members
  for each row execute function public.handle_member_approved();

-- Conta de teste "maria466heloiza@gmail.com" já existe aprovada e nunca passou
-- por essa transição — semeia manualmente aqui, uma única vez.
do $$
declare
  maria_id uuid;
begin
  select user_id into maria_id from public.members where email = 'maria466heloiza@gmail.com';
  if maria_id is not null then
    perform public.seed_new_account(maria_id);
  end if;
end $$;

-- Primeiro usuário (handle_new_user) também precisa semear ao virar admin
-- aprovado direto, sem passar pelo UPDATE de aprovação.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_first boolean;
  new_role public.role_type;
  new_status public.member_status;
begin
  select not exists (select 1 from public.members) into is_first;
  new_role := (case when is_first then 'admin' else 'usuario' end)::public.role_type;
  new_status := (case when is_first then 'aprovado' else 'pendente' end)::public.member_status;
  insert into public.members (user_id, email, role, status)
  values (new.id, new.email, new_role, new_status)
  on conflict (user_id) do nothing;
  if new_status = 'aprovado' then
    perform public.seed_new_account(new.id);
  end if;
  return new;
end;
$$;

-- Papel: ninguém além do administrador original fica com 'admin'.
do $$
declare
  admin_id uuid;
begin
  select user_id into admin_id from public.members where email = 'kawanvictortelesdasilvasilva@gmail.com';
  update public.members set role = 'usuario' where user_id <> admin_id and role = 'admin';
end $$;

-- ============================================================================
-- 5. RLS: isolamento por dono em vez de papel global. Nenhuma linha de outra
--    conta é visível nem gravável, nem para o administrador.
-- ============================================================================

-- current_role()/is_editor_or_admin() não fazem mais sentido (não há papel
-- compartilhado dentro de um QTA) — mantidos só para compatibilidade do
-- "admin" nas policies de members; is_approved() continua sendo o gate real.

drop policy if exists calendar_settings_select on public.calendar_settings;
drop policy if exists calendar_settings_write on public.calendar_settings;
create policy calendar_settings_select on public.calendar_settings
  for select to authenticated using (owner_id = auth.uid() and public.is_approved());
create policy calendar_settings_write on public.calendar_settings
  for all to authenticated using (owner_id = auth.uid() and public.is_approved()) with check (owner_id = auth.uid() and public.is_approved());

drop policy if exists categories_select on public.categories;
drop policy if exists categories_write on public.categories;
create policy categories_select on public.categories
  for select to authenticated using (owner_id = auth.uid() and public.is_approved());
create policy categories_write on public.categories
  for all to authenticated using (owner_id = auth.uid() and public.is_approved()) with check (owner_id = auth.uid() and public.is_approved());

drop policy if exists responsibles_select on public.responsibles;
drop policy if exists responsibles_insert on public.responsibles;
drop policy if exists responsibles_update on public.responsibles;
drop policy if exists responsibles_delete on public.responsibles;
create policy responsibles_select on public.responsibles
  for select to authenticated using (owner_id = auth.uid() and public.is_approved());
create policy responsibles_write on public.responsibles
  for all to authenticated using (owner_id = auth.uid() and public.is_approved()) with check (owner_id = auth.uid() and public.is_approved());

drop policy if exists events_select on public.events;
drop policy if exists events_write on public.events;
create policy events_select on public.events
  for select to authenticated using (owner_id = auth.uid() and public.is_approved());
create policy events_write on public.events
  for all to authenticated using (owner_id = auth.uid() and public.is_approved()) with check (owner_id = auth.uid() and public.is_approved());

drop policy if exists event_responsibles_select on public.event_responsibles;
drop policy if exists event_responsibles_write on public.event_responsibles;
create policy event_responsibles_select on public.event_responsibles
  for select to authenticated using (
    public.is_approved()
    and exists (select 1 from public.events e where e.id = event_responsibles.event_id and e.owner_id = auth.uid())
  );
create policy event_responsibles_write on public.event_responsibles
  for all to authenticated using (
    public.is_approved()
    and exists (select 1 from public.events e where e.id = event_responsibles.event_id and e.owner_id = auth.uid())
  ) with check (
    public.is_approved()
    and exists (select 1 from public.events e where e.id = event_responsibles.event_id and e.owner_id = auth.uid())
  );

-- share_links: só o dono acessa pela API normal (o link público em si é
-- resolvido pela Edge Function com service role, sem passar por RLS).
drop policy if exists share_links_admin on public.share_links;
create policy share_links_owner on public.share_links
  for all to authenticated using (owner_id = auth.uid() and public.is_approved()) with check (owner_id = auth.uid() and public.is_approved());

-- members: continua igual (cada um lê a própria linha; admin lê/escreve
-- todas — mas só esta tabela, nunca eventos/categorias/etc de ninguém).
