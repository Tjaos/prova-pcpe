import { createHash } from "node:crypto";
import { readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const staging = path.resolve(process.argv[2] ?? ".import-staging");
const MAX_SQL_BYTES = 150_000;
const questionsData = JSON.parse(
  await readFile(path.join(staging, "parsed-questions.json"), "utf8"),
);
const syllabusData = JSON.parse(
  await readFile(path.join(staging, "parsed-syllabus.json"), "utf8"),
);
const questions = questionsData.questions.filter((question) => question.importable);
const allowedRoles = new Set(["agente", "escrivao", "delegado"]);
const hashes = new Set();

for (const question of questions) {
  if (
    question.validationErrors.length ||
    question.options.length !== 5 ||
    question.options.some((option) => !option.text.trim() || !option.explanation.trim()) ||
    question.correctLabel === null ||
    question.targetRoles.length === 0 ||
    question.targetRoles.some((role) => !allowedRoles.has(role))
  ) {
    throw new Error(
      `Questão marcada para importação sem validação integral: ${question.sourceFilename} Q${question.questionNumber}`,
    );
  }
  if (hashes.has(question.hash)) {
    throw new Error(`Questão duplicada no conjunto validado: ${question.hash}`);
  }
  hashes.add(question.hash);
}

if (syllabusData.curriculum.length === 0) {
  throw new Error("Nenhuma disciplina do edital foi extraída.");
}

function sql(value) {
  if (value === null || value === undefined) return "null";
  const escaped = String(value)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "''")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t");
  return `E'${escaped}'`;
}

function uuid(value) {
  const hex = createHash("md5").update(value).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function splitRows(rows, buildStatement) {
  const batches = [];
  let batch = [];

  for (const row of rows) {
    const candidate = [...batch, row];
    if (
      batch.length > 0 &&
      Buffer.byteLength(buildStatement(candidate), "utf8") >
        MAX_SQL_BYTES - 2_000
    ) {
      batches.push(batch);
      batch = [row];
    } else {
      batch = candidate;
    }
  }
  if (batch.length > 0) batches.push(batch);

  return batches.map((rowsInBatch) => {
    const statement = buildStatement(rowsInBatch);
    if (Buffer.byteLength(statement, "utf8") > MAX_SQL_BYTES - 2_000) {
      throw new Error(
        `Uma linha SQL excede o limite seguro de ${MAX_SQL_BYTES - 2_000} bytes.`,
      );
    }
    return statement;
  });
}

const statements = [
  `update public.subjects
set slug = 'direito-civil-e-empresarial'
where slug = 'direito-civil-eempresarial'
  and not exists (
    select 1 from public.subjects where slug = 'direito-civil-e-empresarial'
  );`,
  `insert into public.subjects (name, slug, sort_order)
values ('Arquivologia', 'arquivologia', 18)
on conflict (slug) do update set name = excluded.name;`,
  `alter table public.questions
  add column if not exists source_sha256 text,
  add column if not exists source_role text;`,
  `create unique index if not exists questions_hash_unique
on public.questions(hash) where hash is not null;`,
  `do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'question_options_question_id_id_key'
      and conrelid = 'public.question_options'::regclass
  ) then
    alter table public.question_options
      add constraint question_options_question_id_id_key unique (question_id, id);
  end if;
end $$;`,
  `create table if not exists public.question_roles (
  question_id uuid not null references public.questions(id) on delete cascade,
  role public.target_role not null,
  primary key (question_id, role)
);`,
  `create table if not exists public.question_option_explanations (
  question_id uuid not null,
  option_id uuid not null,
  explanation text not null,
  source_references jsonb not null default '[]',
  primary key (question_id, option_id),
  foreign key (question_id, option_id)
    references public.question_options(question_id, id) on delete cascade
);`,
  `alter table public.question_roles enable row level security;
alter table public.question_option_explanations enable row level security;
  revoke all on public.question_roles from public, anon, authenticated;
  revoke all on public.question_option_explanations from public, anon, authenticated;
  grant select, insert, update, delete on public.question_roles to authenticated;
  grant select, insert, update, delete on public.question_option_explanations to authenticated;`,
  `do $$ begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'question_roles'
      and policyname = 'question role read'
  ) then
    create policy "question role read" on public.question_roles
      for select using (auth.uid() is not null);
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'question_roles'
      and policyname = 'admin manages question roles'
  ) then
    create policy "admin manages question roles" on public.question_roles
      for all using (public.is_admin()) with check (public.is_admin());
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'question_option_explanations'
      and policyname = 'admin manages question explanations'
  ) then
    create policy "admin manages question explanations"
      on public.question_option_explanations
      for all using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;`,
  `drop function if exists public.submit_answer(uuid, uuid, integer);
create function public.submit_answer(
  p_question_id uuid,
  p_option_id uuid,
  p_elapsed_seconds integer default null
)
returns table(
  is_correct boolean,
  correct_option_id uuid,
  selected_explanation text,
  correct_explanation text
)
language plpgsql security definer set search_path = public as $$
declare
  v_correct uuid;
  v_status answer_key_status;
  v_result boolean;
  v_selected_explanation text;
  v_correct_explanation text;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if p_elapsed_seconds is not null and p_elapsed_seconds < 0 then
    raise exception 'invalid elapsed time';
  end if;
  if not exists (
    select 1 from public.questions q
    where q.id = p_question_id and q.status = 'valid'
  ) then
    raise exception 'question unavailable';
  end if;

  select k.option_id, k.status into v_correct, v_status
  from public.question_answer_keys k
  join public.question_options correct_option
    on correct_option.id = k.option_id
   and correct_option.question_id = k.question_id
  where k.question_id = p_question_id;

  if v_status is distinct from 'definitive' or v_correct is null then
    raise exception 'answer key not confirmed';
  end if;
  if not exists (
    select 1 from public.question_options selected_option
    where selected_option.id = p_option_id
      and selected_option.question_id = p_question_id
  ) then
    raise exception 'option does not belong to question';
  end if;

  select e.explanation into v_selected_explanation
  from public.question_option_explanations e
  where e.question_id = p_question_id and e.option_id = p_option_id;
  select e.explanation into v_correct_explanation
  from public.question_option_explanations e
  where e.question_id = p_question_id and e.option_id = v_correct;
  if v_selected_explanation is null or v_correct_explanation is null then
    raise exception 'answer explanation not available';
  end if;

  v_result := v_correct = p_option_id;
  insert into public.question_attempts(user_id, question_id, option_id, is_correct, elapsed_seconds)
  values(auth.uid(), p_question_id, p_option_id, v_result, p_elapsed_seconds);

  insert into public.error_notebook(user_id, question_id, last_error_at, error_count)
  values(auth.uid(), p_question_id, case when not v_result then now() else null end,
         case when not v_result then 1 else 0 end)
  on conflict (user_id, question_id) do update set
    last_error_at = case when not v_result then now() else error_notebook.last_error_at end,
    error_count = error_notebook.error_count + case when not v_result then 1 else 0 end,
    later_correct_count = error_notebook.later_correct_count + case when v_result then 1 else 0 end,
    next_review_at = case when not v_result then (current_date + 1)
                          else (current_date + 3) end;

  return query select v_result, v_correct, v_selected_explanation, v_correct_explanation;
end;
$$;
revoke execute on function public.submit_answer(uuid, uuid, integer) from public, anon;
grant execute on function public.submit_answer(uuid, uuid, integer) to authenticated;`,
];

const uniqueSyllabus = new Map();
for (const item of syllabusData.curriculum) {
  const key = `${item.role}:${item.subjectSlug}`;
  if (uniqueSyllabus.has(key)) {
    throw new Error(`Disciplina duplicada para cargo: ${key}`);
  }
  uniqueSyllabus.set(key, item);
}

const topicValues = [...uniqueSyllabus.values()]
  .map((item) => {
    const markdown = `Programa do edital PCPE 2026 (página ${item.sourcePage ?? "não identificada"}).\nFonte oficial: ${syllabusData.sourceUrl}\n\n${item.syllabusText}`;
    return `(${sql(item.role)}, ${sql(item.subjectSlug)}, ${sql(`${item.role}-edital-2026`)}, ${sql(markdown)})`;
  })
  .join(",\n");
statements.push(`with curriculum(role, subject_slug, topic_slug, markdown) as (
  values
${topicValues}
)
insert into public.topics(subject_id, slug, code, name, markdown, status)
select s.id, c.topic_slug, 'PCPE 2026', 'Programa do edital 2026', c.markdown, 'syllabus_only'
from curriculum c
join public.subjects s on s.slug = c.subject_slug
on conflict (subject_id, slug) do update set
  code = excluded.code,
  name = excluded.name,
  markdown = excluded.markdown,
  status = excluded.status;

with curriculum(role, subject_slug, topic_slug, markdown) as (
  values
${topicValues}
)
insert into public.role_topics(role, topic_id)
select c.role::public.target_role, t.id
from curriculum c
join public.subjects s on s.slug = c.subject_slug
join public.topics t on t.subject_id = s.id and t.slug = c.topic_slug
on conflict (role, topic_id) do nothing;`);

const questionRows = questions.map((question) => {
  const id = uuid(`question:${question.hash}`);
  const topicSlug = `${question.targetRoles[0]}-edital-2026`;
  return {
    ...question,
    id,
    topicSlug,
    optionRows: question.options.map((option, index) => ({
      ...option,
      id: uuid(`option:${question.hash}:${option.label}`),
      sortOrder: index,
    })),
  };
});

const questionStatements = splitRows(
  questionRows.map(
    (question) =>
      `(${sql(question.id)}::uuid, ${sql(question.subjectSlug)}, ${sql(question.topicSlug)}, ${sql(question.stem)}, ${sql(question.sourceUrl)}, ${sql(question.sourceName)}, ${question.sourceYear}, ${sql(String(question.questionNumber))}, ${sql(question.hash)}, ${sql(question.sourceSha256)}, ${sql(question.sourceRole)})`,
  ),
  (rows) => `with imported(id, subject_slug, topic_slug, stem, source_url, source_name, source_year, source_number, hash, source_sha256, source_role) as (
  values
${rows.join(",\n")}
)
insert into public.questions(
  id, subject_id, topic_id, type, origin, status, stem, source_url,
  source_name, source_year, source_number, hash, source_sha256, source_role, validated_at
)
select i.id::uuid, s.id, t.id, 'multiple_choice', 'official', 'valid', i.stem,
       i.source_url, i.source_name, i.source_year, i.source_number, i.hash,
       i.source_sha256, i.source_role, now()
from imported i
join public.subjects s on s.slug = i.subject_slug
join public.topics t on t.subject_id = s.id and t.slug = i.topic_slug
on conflict (hash) where hash is not null do update set
  subject_id = excluded.subject_id,
  topic_id = excluded.topic_id,
  stem = excluded.stem,
  source_url = excluded.source_url,
  source_name = excluded.source_name,
  source_year = excluded.source_year,
  source_number = excluded.source_number,
  source_sha256 = excluded.source_sha256,
  source_role = excluded.source_role,
  status = 'valid',
  validated_at = now();`,
);

const optionRows = questionRows.flatMap((question) =>
  question.optionRows.map(
    (option) =>
      `(${sql(option.id)}::uuid, ${sql(question.id)}::uuid, ${sql(option.label)}, ${sql(option.text.replace(/\s+/g, " ").trim())}, ${option.sortOrder})`,
  ),
);
const optionStatements = splitRows(optionRows, (rows) => `insert into public.question_options(id, question_id, label, text, sort_order)
values
${rows.join(",\n")}
on conflict (id) do update set
  question_id = excluded.question_id,
  label = excluded.label,
  text = excluded.text,
  sort_order = excluded.sort_order;`);

const roleRows = questionRows.flatMap((question) =>
  question.targetRoles.map(
    (role) => `(${sql(question.id)}::uuid, ${sql(role)}::public.target_role)`,
  ),
);
const roleStatements = splitRows(roleRows, (rows) => `insert into public.question_roles(question_id, role)
values
${rows.join(",\n")}
on conflict (question_id, role) do nothing;`);

const keyRows = questionRows.map((question) => {
  const correctOption = question.optionRows.find(
    (option) => option.label === question.correctLabel,
  );
  const references = {
    source_url: question.sourceUrl,
    source_pdf: question.sourceFilename,
    source_sha256: question.sourceSha256,
    source_year: question.sourceYear,
    source_question_number: question.questionNumber,
    role_mapping: question.sourceRole
      ? "Cargo identificado no nome do arquivo de origem."
      : "Compatibilidade curricular com o edital PCPE 2026; o PDF não identifica o cargo.",
  };
  return { question, correctOption, references };
});
const keyStatements = splitRows(
  keyRows.map(
    ({ question, correctOption, references }) =>
      `(${sql(question.id)}::uuid, ${sql(correctOption.id)}::uuid, 'definitive', ${sql(correctOption.explanation.replace(/\s+/g, " ").trim())}, ${sql(JSON.stringify(references))}::jsonb)`,
  ),
  (rows) => `insert into public.question_answer_keys(question_id, option_id, status, explanation, source_references)
values
${rows.join(",\n")}
on conflict (question_id) do update set
  option_id = excluded.option_id,
  status = excluded.status,
  explanation = excluded.explanation,
  source_references = excluded.source_references;`,
);

const explanationRows = questionRows.flatMap((question) => {
  const references = {
    source_pdf: question.sourceFilename,
    source_sha256: question.sourceSha256,
    source_question_number: question.questionNumber,
  };
  return question.optionRows.map(
    (option) =>
      `(${sql(question.id)}::uuid, ${sql(option.id)}::uuid, ${sql(option.explanation.replace(/\s+/g, " ").trim())}, ${sql(JSON.stringify(references))}::jsonb)`,
  );
});
const explanationStatements = splitRows(
  explanationRows,
  (rows) => `insert into public.question_option_explanations(question_id, option_id, explanation, source_references)
values
${rows.join(",\n")}
on conflict (question_id, option_id) do update set
  explanation = excluded.explanation,
  source_references = excluded.source_references;`,
);
explanationStatements[explanationStatements.length - 1] += `

select
  (select count(*) from public.questions where source_year = 2023 and origin = 'official') as imported_questions,
  (select count(*) from public.question_roles qr join public.questions q on q.id = qr.question_id where q.source_year = 2023) as role_assignments,
  (select count(*) from public.topics where slug like '%-edital-2026') as syllabus_sections;`;

const outputDirectory = path.resolve(process.cwd(), "supabase", "migrations");
const generatedMigrationPattern =
  /^20261217\d{4}_question_bank_(?:and_curriculum|schema|questions|options|roles|answer_keys|explanations)(?:_part_\d{2})?\.sql$/;
for (const filename of await readdir(outputDirectory)) {
  if (generatedMigrationPattern.test(filename)) {
    await unlink(path.join(outputDirectory, filename));
  }
}

let migrationVersion = 202612170002;
let migrationCount = 0;
const migrationHeader = `-- Generated import. Execute after 202612170001_add_escrivao_target_role.sql.
-- Source: locally validated PCPE question PDFs and official 2026 edital.

`;

async function writeMigration(name, content) {
  const filename = `${migrationVersion++}_${name}.sql`;
  const outputPath = path.join(outputDirectory, filename);
  const migration = migrationHeader + content + "\n";
  await writeFile(outputPath, migration, "utf8");
  migrationCount += 1;
  return {
    filename,
    bytes: Buffer.byteLength(migration, "utf8"),
  };
}

const writtenMigrations = [
  await writeMigration("question_bank_schema", statements.join("\n\n")),
];

async function writeBatchedMigrations(name, sqlStatements) {
  for (let index = 0; index < sqlStatements.length; index += 1) {
    const part = String(index + 1).padStart(2, "0");
    writtenMigrations.push(
      await writeMigration(`${name}_part_${part}`, sqlStatements[index]),
    );
  }
}

await writeBatchedMigrations("question_bank_questions", questionStatements);
await writeBatchedMigrations("question_bank_options", optionStatements);
await writeBatchedMigrations("question_bank_roles", roleStatements);
await writeBatchedMigrations("question_bank_answer_keys", keyStatements);
await writeBatchedMigrations(
  "question_bank_explanations",
  explanationStatements,
);

const largestMigration = Math.max(...writtenMigrations.map(({ bytes }) => bytes));
if (largestMigration > MAX_SQL_BYTES) {
  throw new Error(`Migration excedeu o limite de ${MAX_SQL_BYTES} bytes.`);
}

console.log(
  `Generated ${questions.length} validated questions, ${roleRows.length} role assignments, ${optionRows.length} options and ${uniqueSyllabus.size} curriculum sections in ${migrationCount} migrations (largest: ${largestMigration} bytes).`,
);
