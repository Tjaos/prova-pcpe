import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, BookOpenCheck, CircleHelp, ExternalLink, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { isTargetRole, TARGET_ROLES, TARGET_ROLE_LABELS } from "@/lib/roles";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ cargo?: string | string[]; disciplina?: string | string[] }>;
}) {
  await connection();
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const requestedRole = Array.isArray(params.cargo) ? params.cargo[0] : params.cargo;
  const requestedSubject = Array.isArray(params.disciplina)
    ? params.disciplina[0]
    : params.disciplina;
  const profileResult = isTargetRole(requestedRole)
    ? { data: null, error: null }
    : await supabase
        .from("profiles")
        .select("target_role")
        .eq("id", user.id)
        .maybeSingle();
  const { data: profile, error: profileError } = profileResult;
  if (profileError) {
    console.error("Unable to load profile preference on questions page", {
      code: profileError.code,
      message: profileError.message,
      details: profileError.details,
      hint: profileError.hint,
    });
  }
  const role = isTargetRole(requestedRole)
    ? requestedRole
    : isTargetRole(profile?.target_role)
      ? profile.target_role
      : "agente";

  let pageError = "";
  let questions: Array<{
    id: string;
    stem: string | null;
    source_name: string | null;
    source_year: number | null;
    source_number: string | null;
    origin: string;
    subjects: Array<{ name: string; slug: string }> | null;
  }> = [];
  let subjectName = "";

  if (!pageError) {
    const { data: roleQuestionRows, error: roleQuestionsError } = await supabase
      .from("question_roles")
      .select("question_id")
      .eq("role", role);
    if (roleQuestionsError) {
      console.error("Unable to load questions for role", {
        code: roleQuestionsError.code,
        message: roleQuestionsError.message,
        details: roleQuestionsError.details,
        hint: roleQuestionsError.hint,
      });
      pageError = "Não foi possível carregar as questões deste cargo.";
    } else {
      const questionIds = (roleQuestionRows ?? []).map((row) => row.question_id as string);
      let subjectId: string | null = null;
      if (requestedSubject) {
        const { data: subject, error: subjectError } = await supabase
          .from("subjects")
          .select("id,name")
          .eq("slug", requestedSubject)
          .maybeSingle();
        if (subjectError) {
          console.error("Unable to load selected question subject", {
            code: subjectError.code,
            message: subjectError.message,
            details: subjectError.details,
            hint: subjectError.hint,
          });
          pageError = "Não foi possível carregar a disciplina selecionada.";
        } else if (subject) {
          subjectId = subject.id;
          subjectName = subject.name;
        } else {
          pageError = "A disciplina selecionada não foi encontrada.";
        }
      }

      if (!pageError && questionIds.length > 0) {
        const { data, error: questionsError } = await supabase
          .from("questions")
          .select("id, stem, source_name, source_year, source_number, origin, subject_id, subjects(name,slug)")
          .eq("status", "valid")
          .in("id", questionIds)
          .limit(250);
        if (questionsError) {
          console.error("Unable to load question bank", {
            code: questionsError.code,
            message: questionsError.message,
            details: questionsError.details,
            hint: questionsError.hint,
          });
          pageError = "Não foi possível carregar o banco de questões.";
        } else {
          questions = (data ?? [])
            .filter((question) => !subjectId || question.subject_id === subjectId)
            .map((question) => ({
              ...question,
              subjects: question.subjects ?? null,
            }));
        }
      }
    }
  }

  return (
    <AppShell>
      <main className="app-content">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Prática com propósito</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#17231d]">Banco de questões</h1>
            <p className="mt-2 text-sm text-[#607068]">
              Questões oficiais de 2023 vinculadas aos assuntos do edital de 2026.
            </p>
          </div>
          <a
            href="https://www.cebraspe.org.br/concursos/pc_pe_26"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#dce5de] bg-white px-3 text-sm font-semibold text-[#244D3B] no-underline transition hover:border-[#9eb2a3]"
          >
            Site oficial do Cebraspe <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filtrar questões por cargo">
          {TARGET_ROLES.map((targetRole) => (
            <Link
              key={targetRole}
              href={`/questoes?cargo=${targetRole}`}
              aria-current={role === targetRole ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-semibold no-underline transition ${
                role === targetRole
                  ? "border-[#244D3B] bg-[#244D3B] text-white"
                  : "border-[#dce5de] bg-white text-[#52635a] hover:border-[#9eb2a3]"
              }`}
            >
              {TARGET_ROLE_LABELS[targetRole]}
            </Link>
          ))}
        </nav>

        {profileError && (
          <p
            role="status"
            className="mt-5 rounded-lg border border-[#eadcae] bg-[#fff9e8] p-4 text-sm text-[#64521a]"
          >
            Não foi possível carregar sua preferência de cargo. Exibindo questões para Agente; você pode selecionar outro cargo acima.
          </p>
        )}

        <div className="surface-card mt-6 flex items-center gap-3 p-4 sm:p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f1eb] text-[#244D3B]">
            <Search size={19} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#23372b]">Questões verificadas, sem surpresas</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#607068]">
              A origem e o gabarito precisam ser conferidos. Questões de terceiros só são incluídas quando há autorização de uso.
            </p>
          </div>
        </div>

        {pageError ? (
          <div role="alert" className="mt-6 rounded-xl border border-[#f1c5c1] bg-[#fff4f3] p-5 text-sm text-[#8f2119]">
            {pageError}
          </div>
        ) : !questions?.length ? (
          <section className="surface-card mt-6 px-6 py-12 text-center sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8f1eb] text-[#244D3B]">
              <CircleHelp size={27} aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-bold text-[#17231d]">
              {requestedSubject && subjectName ? `Nenhuma questão de ${subjectName} para este cargo` : "Seu banco está começando"}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#607068]">
              Ainda não há questões vinculadas a {TARGET_ROLE_LABELS[role]} nesta seleção. Consulte também o programa completo na página de conteúdos.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={`/conteudos?cargo=${role}`} className="primary-button">
                <BookOpenCheck size={17} aria-hidden="true" /> Ver conteúdos
              </Link>
              <a
                href="https://www.cebraspe.org.br/concursos/pc_pe_26"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#dce5de] bg-white px-4 text-sm font-bold text-[#244D3B] no-underline"
              >
                Edital oficial <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
            <p className="mx-auto mt-5 max-w-xl text-xs leading-relaxed text-[#77857e]">
              As questões importadas são de 2023 e mantêm o ano e a origem para não serem confundidas com a prova de 2026.
            </p>
          </section>
        ) : (
          <section className="mt-6 space-y-3" aria-label="Lista de questões">
            {questions.map((question) => {
              const subject = question.subjects?.[0]?.name;
              return (
                <Link
                  key={question.id}
                  href={`/questoes/${question.id}`}
                  className="surface-card block p-5 no-underline transition hover:-translate-y-0.5 hover:border-[#a9c1af] hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#607068]">
                    <span className="rounded-full bg-[#e8f1eb] px-2.5 py-1 text-[#244D3B]">{subject ?? "Disciplina a classificar"}</span>
                    {question.source_name && <span>{question.source_name}</span>}
                    {question.source_year && <span>· {question.source_year}</span>}
                    {question.source_number && <span>· Questão {question.source_number}</span>}
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#26372d]">
                    {question.stem || "Enunciado não cadastrado"}
                  </p>
                </Link>
              );
            })}
          </section>
        )}
      </main>
    </AppShell>
  );
}
