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

Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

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

O edital consolidado da PCPE 2026 esta registrado em `supabase/migrations/202612160002_seed.sql`. Os topicos detalhados ainda precisam ser carregados integralmente antes de declarar cobertura completa.

## Limitacoes atuais

A integracao Supabase nao pode ser validada sem credenciais externas. E necessario executar as migrations e importar dados reais antes do uso.
