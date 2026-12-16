# Regras permanentes — Missao PCPE

- Linguagem da interface: portugues brasileiro.
- Nao armazenar senhas manualmente; usar Supabase Auth.
- Nao expor gabaritos ao navegador ou ao banco para usuarios comuns.
- Avaliar respostas por RPC transacional no backend.
- Preservar o historico de todas as tentativas.
- Dados individuais protegidos por RLS.
- Questoes oficiais exigem prova e gabarito verificaveis.
- Nunca apresentar conteudo gerado por IA como oficial.
- Usar America/Recife para agendamentos.
- Preferir Server Components e rotas privadas no servidor.
- Migracoes versionadas em `supabase/migrations`.
- Nunca commitar credenciais; manter somente `.env.example`.

## Comandos
- `npm run dev`
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run test:e2e`
- `npm run build`
- `npx supabase db push`
