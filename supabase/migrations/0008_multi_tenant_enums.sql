-- QTA multi-tenant, parte 1: só os novos valores de enum. Em arquivo
-- separado de propósito — o Postgres não deixa usar um valor de enum recém
-- adicionado na MESMA transação em que foi criado, e cada migração roda
-- como uma transação própria. A parte 2 (0009) já pode usar estes valores
-- com segurança, pois esta já terá sido commitada antes.

do $$ begin
  alter type public.role_type add value if not exists 'usuario';
exception
  when duplicate_object then null;
end $$;

do $$ begin
  alter type public.member_status add value if not exists 'recusado';
exception
  when duplicate_object then null;
end $$;

do $$ begin
  alter type public.member_status add value if not exists 'bloqueado';
exception
  when duplicate_object then null;
end $$;
