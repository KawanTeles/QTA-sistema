-- Configuração inicial do calendário. Idempotente: só insere se a linha
-- singleton ainda não existir.

insert into public.calendar_settings (id, name, year, pdf_header_text)
values (true, 'QTA 2027', 2027, 'QTA 2027')
on conflict (id) do nothing;
