-- QTA — schema inicial
-- Idempotente: pode ser executada mais de uma vez sem duplicar nem destruir dados.

create extension if not exists pgcrypto;

-- Tipos -----------------------------------------------------------------

do $$ begin
  create type public.role_type as enum ('admin', 'editor', 'leitor');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.event_type as enum ('atividade', 'feriado');
exception
  when duplicate_object then null;
end $$;

-- Tabelas -----------------------------------------------------------------

create table if not exists public.calendar_settings (
  id boolean primary key default true,
  name text not null default 'QTA 2027',
  year int not null default 2027,
  pdf_header_text text not null default 'QTA 2027',
  updated_at timestamptz not null default now(),
  constraint calendar_settings_singleton check (id = true)
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.responsibles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role public.role_type not null default 'leitor',
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  start_date date not null,
  end_date date not null,
  start_time time,
  location text,
  category_id uuid references public.categories (id) on delete set null,
  notes text,
  type public.event_type not null default 'atividade',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_end_after_start check (end_date >= start_date)
);

create index if not exists events_start_date_idx on public.events (start_date);
create index if not exists events_end_date_idx on public.events (end_date);
create index if not exists events_category_idx on public.events (category_id);

create table if not exists public.event_responsibles (
  event_id uuid not null references public.events (id) on delete cascade,
  responsible_id uuid not null references public.responsibles (id) on delete cascade,
  primary key (event_id, responsible_id)
);

create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  filter_category_id uuid references public.categories (id) on delete set null,
  filter_responsible_id uuid references public.responsibles (id) on delete set null,
  label text
);

-- updated_at automático -----------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.events;
create trigger set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.calendar_settings;
create trigger set_updated_at
  before update on public.calendar_settings
  for each row execute function public.set_updated_at();

-- Primeiro usuário vira administrador -----------------------------------------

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
  insert into public.members (user_id, email, role)
  values (new.id, new.email, (case when is_first then 'admin' else 'leitor' end)::public.role_type)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Função auxiliar para checar papel sem recursão de RLS ------------------------

create or replace function public.current_role()
returns public.role_type
language sql
security definer
stable
set search_path = public
as $$
  select role from public.members where user_id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.current_role() = 'admin';
$$;

create or replace function public.is_editor_or_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.current_role() in ('editor', 'admin');
$$;

-- RLS ----------------------------------------------------------------------

alter table public.calendar_settings enable row level security;
alter table public.categories enable row level security;
alter table public.responsibles enable row level security;
alter table public.members enable row level security;
alter table public.events enable row level security;
alter table public.event_responsibles enable row level security;
alter table public.share_links enable row level security;

-- calendar_settings: leitura para qualquer usuário autenticado; escrita só admin
drop policy if exists calendar_settings_select on public.calendar_settings;
create policy calendar_settings_select on public.calendar_settings
  for select to authenticated using (true);

drop policy if exists calendar_settings_write on public.calendar_settings;
create policy calendar_settings_write on public.calendar_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- categories: leitura ampla; escrita só admin
drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories
  for select to authenticated using (true);

drop policy if exists categories_write on public.categories;
create policy categories_write on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- responsibles: leitura ampla; criar = editor+admin; alterar/excluir = admin
drop policy if exists responsibles_select on public.responsibles;
create policy responsibles_select on public.responsibles
  for select to authenticated using (true);

drop policy if exists responsibles_insert on public.responsibles;
create policy responsibles_insert on public.responsibles
  for insert to authenticated with check (public.is_editor_or_admin());

drop policy if exists responsibles_update on public.responsibles;
create policy responsibles_update on public.responsibles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists responsibles_delete on public.responsibles;
create policy responsibles_delete on public.responsibles
  for delete to authenticated using (public.is_admin());

-- members: cada um lê a própria linha; admin lê/escreve todas
drop policy if exists members_select_self on public.members;
create policy members_select_self on public.members
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists members_write_admin on public.members;
create policy members_write_admin on public.members
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- events: leitura ampla; escrita editor+admin
drop policy if exists events_select on public.events;
create policy events_select on public.events
  for select to authenticated using (true);

drop policy if exists events_write on public.events;
create policy events_write on public.events
  for all to authenticated using (public.is_editor_or_admin()) with check (public.is_editor_or_admin());

-- event_responsibles: leitura ampla; escrita editor+admin
drop policy if exists event_responsibles_select on public.event_responsibles;
create policy event_responsibles_select on public.event_responsibles
  for select to authenticated using (true);

drop policy if exists event_responsibles_write on public.event_responsibles;
create policy event_responsibles_write on public.event_responsibles
  for all to authenticated using (public.is_editor_or_admin()) with check (public.is_editor_or_admin());

-- share_links: só admin acessa pela API normal. O link público é validado
-- por uma Edge Function com service role (não usa RLS), criada na Etapa 4.
drop policy if exists share_links_admin on public.share_links;
create policy share_links_admin on public.share_links
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
