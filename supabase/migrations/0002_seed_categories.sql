-- Categorias iniciais do QTA. Idempotente: usa nome como chave de conflito,
-- então rodar de novo não duplica. Cores escolhidas para contraste e
-- distinção entre si (a interface também mostra o nome, não só a cor).

insert into public.categories (name, color, sort_order) values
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
on conflict (name) do nothing;
