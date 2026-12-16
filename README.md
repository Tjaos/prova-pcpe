# Missao PCPE

Plataforma privada de estudos para os concursos da Policia Civil de Pernambuco.

**Slogan:** Disciplina hoje, aprovacao amanha.

## Tecnologias

Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL, Zod, React Hook Form, Recharts, Lucide React, Vitest e Playwright.

## Requisitos

- Node.js 20 ou superior
- Conta Supabase
- Conta Vercel para deploy

## Configuracao local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. O app tambem aceita `NEXT_PUBLIC_SUPABASE_ANON_KEY` para manter compatibilidade com configuracoes antigas.

## Supabase

Execute as migrations em `supabase/migrations` pelo SQL Editor ou CLI:

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
```

Cadastre somente os e-mails autorizados na tabela `authorized_users`. Para promover administrador, insira o `user_id` correspondente em `user_roles` com `role = 'admin'`. Nao exponha essa lista ao frontend.

## Scripts

```bash
npm run dev
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```

## Fontes

O edital PCPE 2026 e verticalizado para Agente, Escrivao e Delegado pelas migrations `202612170001` e seguintes. A pagina `/conteudos` exibe o programa oficial por disciplina; materiais didaticos explicativos ainda estao em preparacao.

## Limitacoes atuais

As migrations geradas a partir de `202612170002` importam 188 questoes PCPE/Cebraspe de 2023 aprovadas pela validacao automatica local, preservando respostas e justificativas no servidor. Os arquivos sao divididos em consultas menores para funcionar no SQL Editor. Questões contraditorias ou com texto extraido de forma ilegivel ficam pendentes de revisao e nao sao publicadas. Consulte `docs/QUESTION_IMPORT.md` para reproduzir a extracao e aplicar as migrations no Supabase.
