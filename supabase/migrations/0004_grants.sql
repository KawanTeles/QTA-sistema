-- Concede os privilégios de tabela que o RLS por si só não dá. Sem isso,
-- mesmo as policies corretas resultam em "permission denied". Idempotente:
-- GRANT pode ser reexecutado sem efeito colateral.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.calendar_settings,
  public.categories,
  public.responsibles,
  public.members,
  public.events,
  public.event_responsibles,
  public.share_links
to authenticated;

grant all on
  public.calendar_settings,
  public.categories,
  public.responsibles,
  public.members,
  public.events,
  public.event_responsibles,
  public.share_links
to service_role;
