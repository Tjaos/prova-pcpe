import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, CircleHelp, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { isTargetRole } from "@/lib/roles";
import { getCurriculum } from "@/lib/study/curriculum";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function SubjectContentPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cargo?: string | string[] }>;
}) {
  await connection();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const requestedRole = Array.isArray(query.cargo) ? query.cargo[0] : query.cargo;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profileResult = isTargetRole(requestedRole)
    ? { data: null, error: null }
    : await supabase
        .from("profiles")
        .select("target_role")
        .eq("id", user.id)
        .maybeSingle();
  const { data: profile, error: profileError } = profileResult;
  if (profileError) {
    console.error("Unable to load profile preference on subject content page", {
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
  const { entries, error } = await getCurriculum(supabase, role);
  if (error) {
    return (
      <AppShell>
        <main className="app-content">
          <p role="alert" className="auth-error">{error}</p>
        </main>
      </AppShell>
    );
  }

  const entry = entries.find((item) => item.subject.slug === slug);
  if (!entry) notFound();

  const [citation, sourceLine, ...syllabusLines] = (entry.topic.markdown ?? "").split("\n");
  return (
    <AppShell>
      <main className="app-content">
        {profileError && (
          <p
            role="status"
            className="mb-5 rounded-lg border border-[#eadcae] bg-[#fff9e8] p-4 text-sm text-[#64521a]"
          >
            Não foi possível carregar sua preferência de cargo. Exibindo o conteúdo para Agente; você pode selecionar outro cargo na página de conteúdos.
          </p>
        )}
        <Link
          href={`/conteudos?cargo=${role}`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#52635a] no-underline hover:text-[#244D3B]"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Voltar aos conteúdos
        </Link>

        <section className="surface-card mt-5 overflow-hidden">
          <header className="border-b border-[#e6ece7] bg-[#fbfcfb] px-5 py-5 sm:px-7">
            <p className="eyebrow">{entry.topic.code ?? "Edital PCPE 2026"}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#17231d] sm:text-3xl">
              {entry.subject.name}
            </h1>
            <p className="mt-2 text-sm text-[#607068]">{citation}</p>
            {sourceLine && (
              <a
                href="https://www.cebraspe.org.br/concursos/pc_pe_26"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#244D3B] underline decoration-[#9db6a4] underline-offset-4"
              >
                Fonte: edital oficial <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </header>

          <div className="p-5 sm:p-7">
            <h2 className="text-lg font-bold text-[#20372a]">Assuntos previstos</h2>
            <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#34483b]">
              {syllabusLines.join("\n").trim() || "O programa desta disciplina ainda não foi cadastrado."}
            </div>
            <div className="mt-7 rounded-xl border border-[#eadcae] bg-[#fff9e8] p-4 text-sm leading-relaxed text-[#64521a]">
              Este é o texto do programa do edital. Material explicativo próprio ainda não foi validado para esta disciplina.
            </div>
            <Link
              href={`/questoes?cargo=${role}&disciplina=${entry.subject.slug}`}
              className="primary-button mt-6"
            >
              <CircleHelp size={17} aria-hidden="true" /> Praticar questões desta disciplina
            </Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
