# QTA — Quadro de Trabalho Anual

Calendário anual online para os líderes: eventos com datas, responsáveis, categorias,
exportação em vários formatos e link público de leitura.

Stack: React + TypeScript + Vite, Tailwind CSS, Supabase (Auth, Postgres, RLS, Edge
Functions), deploy na Vercel.

## Rodando localmente

1. Instale as dependências:
   ```
   npm install
   ```
2. Copie `.env.example` para `.env` e preencha com os dados do seu projeto Supabase
   (Project Settings → API). Nunca cole esses valores em texto/chat.
3. Aplique as migrações no projeto Supabase (uma vez, ou sempre que houver uma nova
   em `supabase/migrations/`):
   ```
   npx supabase link --project-ref SEU_PROJECT_REF
   npx supabase db push --remote
   ```
4. Implante as Edge Functions (valida o link público e permite o admin criar
   contas com senha):
   ```
   npx supabase functions deploy public-calendar
   npx supabase functions deploy admin-create-member
   ```
5. (Opcional, só na primeira vez) importe os eventos da planilha de referência:
   ```
   npm run import:qta
   ```
   Precisa de `SUPABASE_SERVICE_ROLE_KEY` no `.env` (só usada por esse script, nunca
   no navegador). Pode rodar quantas vezes quiser — não duplica eventos.
6. Suba o servidor de desenvolvimento:
   ```
   npm run dev
   ```
7. A primeira conta criada (pela tela "Criar conta") vira automaticamente
   Administrador e já entra aprovada. Contas seguintes ficam pendentes até um
   administrador aprovar e escolher o papel em Configurações → Membros, que
   também é onde o administrador pode criar contas diretamente com e-mail e
   senha, já aprovadas.
8. No painel do Supabase, em Authentication → Sign In / Providers → Email,
   desmarque "Confirm email" — a aprovação do administrador já controla quem
   entra, então a confirmação por e-mail (lenta e limitada no plano grátis)
   deixou de ser necessária.

## Scripts úteis

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — build de produção (roda o typecheck junto)
- `npm run typecheck` — só o typecheck
- `npm run lint` — ESLint
- `npm run import:qta` — importa/atualiza eventos a partir do xlsx de referência

## Deploy na Vercel

1. Crie um projeto na Vercel apontando para este repositório. Framework: **Vite**
   (detectado automaticamente).
2. Em Settings → Environment Variables, adicione:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

   Essas duas são as únicas necessárias para o site funcionar — são públicas por
   natureza (o `anon key` do Supabase é feito para rodar no navegador). Nunca
   adicione a `SUPABASE_SERVICE_ROLE_KEY` aqui; ela só é usada localmente pelo
   script de importação.
3. O arquivo `vercel.json` já está configurado para que todas as rotas (inclusive
   o link público `/c/:token`) funcionem corretamente ao serem acessadas direto,
   sem precisar de configuração extra.
4. Dê deploy. Pronto — o domínio da Vercel já serve o app completo.

## Estrutura

```
src/
  pages/        telas (Ano, Mês, Lista, Mais, Baixar, Compartilhar, Configurações, Público)
  components/   componentes compartilhados (modal, filtros, navegação, ícones)
  lib/          cliente Supabase, autenticação, contextos de dados, utilitários
  features/export/   geração de PDF, CSV, XLSX, JSON e ICS
supabase/
  migrations/   schema do banco (SQL, idempotente)
  functions/    Edge Function que valida o link público
scripts/
  import-qta.ts script de importação do xlsx de referência
referencia/
  QTA_para_2027.xlsx   planilha original, mantida como referência histórica
```

## Papéis

- **Administrador** — tudo, inclusive gerenciar membros, categorias, responsáveis e
  links de compartilhamento.
- **Editor** — cria, edita e exclui eventos.
- **Leitor** — só consulta (inclusive quem acessa pelo link público, sem precisar de
  conta).
