-- Corrige bug em public.handle_new_user(): o CASE resolvia para "text",
-- e "text" não tem cast implícito para o enum role_type, o que quebrava
-- a criação de qualquer novo usuário ("Database error saving new user").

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
