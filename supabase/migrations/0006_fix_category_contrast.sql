-- "Evento e projeto" usava #B5651D, que só atinge contraste 3.96:1 contra o
-- fundo claro (abaixo do mínimo de 4.5:1 exigido). Escurecendo para #9C5718
-- (contraste 5.07:1), mantendo a mesma tonalidade de laranja-queimado.

update public.categories
set color = '#9C5718'
where name = 'Evento e projeto' and color = '#B5651D';
