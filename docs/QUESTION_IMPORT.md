# Importacao de questoes

## Seguranca e origem

- Importar somente fontes oficiais cujo uso esteja autorizado.
- Os PDFs originais ficam em `public/provas/`, mas essa pasta e ignorada pelo Git e nao deve ser publicada.
- Os arquivos extraidos e os relatorios ficam em `.import-staging/`, tambem ignorado.
- Nunca gravar respostas corretas ou justificativas em `question_options`; essas linhas podem ser lidas por estudantes autenticados.
- O gabarito fica em `question_answer_keys` e as justificativas por alternativa em `question_option_explanations`, ambas protegidas. `submit_answer` verifica o cargo da questao, a alternativa e o gabarito antes de registrar a tentativa; so entao retorna as justificativas.

## Gerar os dados localmente

Coloque os PDFs autorizados em `public/provas/` e rode, nesta ordem:

```bash
node scripts/importers/extract-pdfs.mjs
node scripts/importers/parse-syllabus.mjs
node scripts/importers/parse-question-pdfs.mjs
node scripts/importers/build-question-bank-migration.mjs
```

Antes de executar as migrations, confira `.import-staging/parsed-questions.json` e `.import-staging/parsed-syllabus.json`. O gerador cria uma sequencia de arquivos SQL em `supabase/migrations`, cada um com no maximo 150 KB, para evitar o limite de tamanho do SQL Editor.

Uma questao so e importada quando tem enunciado, cinco alternativas nao vazias, cinco justificativas, exatamente um marcador explicito de resposta correta, disciplina identificada e compatibilidade com o edital do cargo. Itens com fontes ambíguas, gabaritos contraditorios ou glifos PDF sem mapeamento ficam de fora para revisao manual.

## Conjunto PCPE

Nos arquivos locais analisados foram encontrados 200 candidatos a questao (200 apos remover uma copia identica). A migration foi gerada com 188 questoes unicas verificadas pelo parser, 940 alternativas, 208 vinculos de cargo e 32 secoes de programa do edital. As atribuicoes sao por assunto compativel com o edital 2026; quando o PDF nao identifica o cargo de origem, `source_role` permanece nulo e a atribuicao fica em `question_roles`.

Doze candidatos foram excluidos da importacao automatica: tres questoes com marcacoes de resposta contraditorias, uma sem todas as justificativas, uma sem alternativas extraidas com confianca e nove com glifos incorporados ilegiveis (alguns casos acumulam mais de um motivo). O relatorio local registra cada numero e motivo. As provas sao de 2023; a interface preserva o ano para nao as confundir com a prova de 2026.

Os assuntos do edital foram extraidos para Agente, Escrivao e Delegado. A pagina de conteudos apresenta o texto do programa oficial; isso nao significa que ja exista material didatico explicativo validado para cada assunto.

## Aplicar no Supabase

O tipo do banco precisa conhecer o cargo Escrivao antes da migration de dados:

1. No Supabase, abra **SQL Editor** e execute `supabase/migrations/202612170001_add_escrivao_target_role.sql`.
2. Em uma nova consulta, copie e execute os arquivos gerados em ordem numerica, comecando por `202612170002_question_bank_schema.sql`. Execute cada arquivo em sua propria consulta e aguarde sucesso antes de passar ao proximo.
3. O ultimo arquivo exibe os totais de questoes, vinculos de cargo e secoes do edital. Confira os resultados antes de considerar a importacao concluida.

Se as migrations iniciais foram executadas manualmente pelo SQL Editor, continue por essa sequencia; nao envie chaves `service_role` ao navegador nem ao repositorio. Gere os arquivos novamente apenas antes de aplica-los; depois de aplicados, nao regenere migrations com os mesmos numeros.
