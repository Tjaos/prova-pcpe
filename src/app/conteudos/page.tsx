import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BookOpenCheck, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TARGET_ROLES, TARGET_ROLE_LABELS, isTargetRole } from "@/lib/roles";
import { getCurriculum } from "@/lib/study/curriculum";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function ContentPage({
  searchParams,
}: {
  searchParams: Promise<{ cargo?: string | string[] }>;
}) {
  await connection();
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const requestedRole = Array.isArray(params.cargo) ? params.cargo[0] : params.cargo;
  const profileResult = isTargetRole(requestedRole)
    ? { data: null, error: null }
    : await supabase
        .from("profiles")
        .select("target_role")
        .eq("id", user.id)
        .maybeSingle();
  const { data: profile, error: profileError } = profileResult;
  if (profileError) {
    console.error("Unable to load profile preference on contents page", {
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

  return (
    <AppShell>
      <main className="app-content">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Programa verticalizado</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#17231d]">Conteúdos do edital</h1>
            <p className="mt-2 text-sm text-[#607068]">
              Consulte todos os assuntos do edital PCPE 2026 para o cargo selecionado.
            </p>
          </div>
          <a
            href="https://www.cebraspe.org.br/concursos/pc_pe_26"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#dce5de] bg-white px-3 text-sm font-semibold text-[#244D3B] no-underline transition hover:border-[#9eb2a3]"
          >
            Edital oficial <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Selecionar cargo">
          {TARGET_ROLES.map((targetRole) => (
            <Link
              key={targetRole}
              href={`/conteudos?cargo=${targetRole}`}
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
            Não foi possível carregar sua preferência de cargo. Exibindo o conteúdo para Agente; você pode selecionar outro cargo acima.
          </p>
        )}
        {error && (
          <p role="alert" className="auth-error mt-5">
            {error}
          </p>
        )}

        {!error && entries.length === 0 ? (
          <section className="surface-card mt-6 px-6 py-10 text-center">
            <BookOpenCheck className="mx-auto text-[#244D3B]" size={28} aria-hidden="true" />
            <h2 className="mt-4 text-lg font-bold text-[#17231d]">Programa ainda não cadastrado</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#607068]">
              Execute as migrations do banco para carregar os assuntos oficiais deste cargo.
            </p>
          </section>
        ) : (
          <>
            <section className="mt-6 rounded-xl border border-[#eadcae] bg-[#fff9e8] p-4 text-sm leading-relaxed text-[#64521a]">
              Esta página apresenta o programa oficial do edital, organizado por disciplina. Materiais didáticos completos estão sendo preparados; o texto abaixo não é apresentado como aula ou conteúdo oficial além do próprio edital.
            </section>
            <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Disciplinas">
              {entries.map(({ subject, topic }) => (
                <Link
                  key={topic.id}
                  href={`/conteudos/${subject.slug}?cargo=${role}`}
                  className="surface-card group p-5 no-underline transition hover:-translate-y-0.5 hover:border-[#a9c1af] hover:shadow-md"
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-[#718078]">
                    Programa do edital 2026
                  </p>
                  <h2 className="mt-2 text-lg font-bold text-[#20372a] group-hover:text-[#244D3B]">
                    {subject.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#607068]">
                    Consulte os tópicos oficiais e acesse questões verificadas desta disciplina.
                  </p>
                  <span className="mt-4 inline-flex text-sm font-bold text-[#244D3B]">
                    Ver conteúdo
                  </span>
                </Link>
              ))}
            </section>
          </>
        )}
      </main>
    </AppShell>
  );
}
