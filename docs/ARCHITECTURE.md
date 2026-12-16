# Arquitetura

Aplicacao monolitica modular em Next.js App Router, com Supabase PostgreSQL/Auth e deploy na Vercel.

As regras de negocio ficam em modulos de `src/features` ou em funcoes SQL/RPC. O gabarito nunca e consultado diretamente pelo cliente.
