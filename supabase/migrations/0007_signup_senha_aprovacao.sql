-- Troca o acesso de link mágico por e-mail+senha, com aprovação de administrador:
-- quem se cadastra sozinho entra como "pendente" e fica bloqueado até um admin
-- aprovar e escolher o papel. Quem já tinha membro antes desta migração é
-- aprovado automaticamente (não perde acesso).

do $$ begin
  create type public.member_status as enum ('pendente', 'aprovado');
exception
  when duplicate_object then null;
end $$;

alter table public.members
  add column if not exists status public.member_status not null default 'pendente';

update public.members set status = 'aprovado' where status = 'pendente';

-- Novo cadastro: primeiro usuário vira admin aprovado; os demais entram
-- pendentes (papel "leitor" é só um valor provisório até a aprovação).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_first boolean;
begin
  select not exists (select 1 from public.members) into is_first;
  insert into public.members (user_id, email, role, status)
  values (
    new.id,
    new.email,
    (case when is_first then 'admin' else 'leitor' end)::public.role_type,
    (case when is_first then 'aprovado' else 'pendente' end)::public.member_status
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- current_role() só devolve papel para quem está aprovado, derrubando
-- is_admin()/is_editor_or_admin() automaticamente para pendentes.
create or replace function public.current_role()
returns public.role_type
language sql
security definer
stable
set search_path = public
as $$
  select role from public.members where user_id = auth.uid() and status = 'aprovado';
$$;

create or replace function public.is_approved()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.members where user_id = auth.uid() and status = 'aprovado');
$$;

-- Leitura ampla passa a exigir aprovação, não só estar autenticado.
drop policy if exists calendar_settings_select on public.calendar_settings;
create policy calendar_settings_select on public.calendar_settings
  for select to authenticated using (public.is_approved());

drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories
  for select to authenticated using (public.is_approved());

drop policy if exists responsibles_select on public.responsibles;
create policy responsibles_select on public.responsibles
  for select to authenticated using (public.is_approved());

drop policy if exists events_select on public.events;
create policy events_select on public.events
  for select to authenticated using (public.is_approved());

drop policy if exists event_responsibles_select on public.event_responsibles;
create policy event_responsibles_select on public.event_responsibles
  for select to authenticated using (public.is_approved());
