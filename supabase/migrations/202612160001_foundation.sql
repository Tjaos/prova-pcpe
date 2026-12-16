create extension if not exists "pgcrypto";

do $$ begin
  if not exists (select 1 from pg_type where typname = 'app_role') then execute $type$create type app_role as enum ('student', 'admin')$type$; end if;
  if not exists (select 1 from pg_type where typname = 'target_role') then execute $type$create type target_role as enum ('agente', 'delegado')$type$; end if;
  if not exists (select 1 from pg_type where typname = 'question_type') then execute $type$create type question_type as enum ('multiple_choice', 'true_false', 'written', 'practical_piece')$type$; end if;
  if not exists (select 1 from pg_type where typname = 'question_origin') then execute $type$create type question_origin as enum ('official', 'adapted', 'authorial', 'demonstration')$type$; end if;
  if not exists (select 1 from pg_type where typname = 'question_status') then execute $type$create type question_status as enum ('valid', 'annulled', 'outdated')$type$; end if;
  if not exists (select 1 from pg_type where typname = 'answer_key_status') then execute $type$create type answer_key_status as enum ('preliminary', 'definitive', 'review')$type$; end if;
end $$;

create table if not exists public.authorized_users (
  email text primary key,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  target_role target_role,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role app_role not null default 'student'
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  year integer not null,
  source_url text,
  source_version text,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_roles (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  role target_role not null,
  objective_question_count integer not null,
  objective_minutes integer not null,
  written_minutes integer,
  blueprint jsonb not null default '{}',
  unique(exam_id, role)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  parent_id uuid references public.topics(id) on delete cascade,
  code text,
  name text not null,
  slug text not null,
  markdown text,
  status text not null default 'draft',
  unique(subject_id, slug)
);

create table if not exists public.role_topics (
  role target_role not null,
  topic_id uuid not null references public.topics(id) on delete cascade,
  primary key(role, topic_id)
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id),
  topic_id uuid references public.topics(id),
  type question_type not null default 'multiple_choice',
  origin question_origin not null default 'demonstration',
  status question_status not null default 'valid',
  stem text,
  source_url text,
  source_name text,
  source_year integer,
  source_number text,
  hash text,
  validated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null,
  text text not null,
  sort_order integer not null default 0
);

create table if not exists public.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  option_id uuid references public.question_options(id),
  status answer_key_status not null default 'review',
  explanation text,
  source_references jsonb not null default '[]'
);

create table if not exists public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  option_id uuid references public.question_options(id),
  is_correct boolean,
  elapsed_seconds integer,
  attempted_at timestamptz not null default now()
);

create table if not exists public.error_notebook (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  first_error_at timestamptz not null default now(),
  last_error_at timestamptz,
  error_count integer not null default 1,
  later_correct_count integer not null default 0,
  learning_status text not null default 'learning',
  next_review_at date,
  personal_note text,
  primary key(user_id, question_id)
);

create table if not exists public.review_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  scheduled_for date not null,
  interval_days integer not null,
  completed_at timestamptz,
  unique(user_id, question_id)
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid references public.questions(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, question_id)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id),
  topic_id uuid references public.topics(id),
  active_seconds integer not null default 0,
  started_at timestamptz not null,
  ended_at timestamptz
);

create table if not exists public.mock_exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role target_role not null,
  duration_seconds integer not null,
  status text not null default 'in_progress',
  answers jsonb not null default '{}',
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.authorized_users
    where email = lower(coalesce(new.email, '')) and active
  ) then
    raise exception 'cadastro nao autorizado';
  end if;

  insert into public.profiles(id, name, target_role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data->>'role', '')::target_role
  )
  on conflict (id) do update set
    name = excluded.name,
    target_role = coalesce(profiles.target_role, excluded.target_role);

  insert into public.user_roles(user_id, role) values (new.id, 'student')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'); $$;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.authorized_users enable row level security;
alter table public.exams enable row level security;
alter table public.exam_roles enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.role_topics enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_answer_keys enable row level security;
alter table public.question_attempts enable row level security;
alter table public.error_notebook enable row level security;
alter table public.review_schedules enable row level security;
alter table public.favorites enable row level security;
alter table public.study_sessions enable row level security;
alter table public.mock_exams enable row level security;

create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own role" on public.user_roles for select using (user_id = auth.uid());
create policy "own attempts" on public.question_attempts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own errors" on public.error_notebook for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own reviews" on public.review_schedules for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own study" on public.study_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own mocks" on public.mock_exams for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "published subjects" on public.subjects for select using (auth.uid() is not null);
create policy "published topics" on public.topics for select using (auth.uid() is not null);
create policy "role topics" on public.role_topics for select using (auth.uid() is not null);
create policy "published questions" on public.questions for select using (auth.uid() is not null);
create policy "question options" on public.question_options for select using (auth.uid() is not null);

create policy "exam read" on public.exams for select using (auth.uid() is not null);
create policy "exam role read" on public.exam_roles for select using (auth.uid() is not null);

create policy "admin manages users" on public.authorized_users for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages subjects" on public.subjects for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages topics" on public.topics for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages questions" on public.questions for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages options" on public.question_options for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manages keys" on public.question_answer_keys for all using (public.is_admin()) with check (public.is_admin());

revoke select on public.question_answer_keys from anon, authenticated;
grant select on public.profiles, public.subjects, public.topics, public.role_topics, public.questions, public.question_options to authenticated;

create or replace function public.submit_answer(p_question_id uuid, p_option_id uuid, p_elapsed_seconds integer default null)
returns table(is_correct boolean, correct_option_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_correct uuid;
  v_status answer_key_status;
  v_result boolean;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  select k.option_id, k.status into v_correct, v_status
  from public.question_answer_keys k
  where k.question_id = p_question_id;

  if v_status is distinct from 'definitive' or v_correct is null then
    raise exception 'gabarito nao confirmado';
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

  return query select v_result, v_correct;
end;
$$;

revoke execute on function public.submit_answer(uuid, uuid, integer) from public, anon;
grant execute on function public.submit_answer(uuid, uuid, integer) to authenticated;
