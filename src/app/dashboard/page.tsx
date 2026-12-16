import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, BookOpenCheck, CircleHelp, Clock3, RotateCcw } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { createServerSupabase } from "@/lib/supabase/server";
import { isTargetRole, TARGET_ROLE_LABELS } from "@/lib/roles";

export default async function DashboardPage() {
  await connection();
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("name,target_role")
    .eq("id", user.id)
    .single();

  const [{ count: attempts }, { data: attemptRows }, { count: pendingReviews }] = await Promise.all([
    supabase.from("question_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("question_attempts").select("question_id").eq("user_id", user.id),
    supabase.from("review_schedules").select("*", { count: "exact", head: true })
      .eq("user_id", user.id).is("completed_at", null),
  ]);

  const uniqueQuestions = new Set((attemptRows ?? []).map((attempt) => attempt.question_id)).size;
  const name = profile?.name?.trim().split(/\s+/)[0] || "estudante";
  const role = TARGET_ROLE_LABELS[
    isTargetRole(profile?.target_role) ? profile.target_role : "agente"
  ];
  const stats = [
    { label: "Questões respondidas", value: attempts ?? 0, icon: CircleHelp, detail: "Tentativas registradas" },
    { label: "Questões diferentes", value: uniqueQuestions, icon: BookOpenCheck, detail: "Itens únicos estudados" },
    { label: "Revisões pendentes", value: pendingReviews ?? 0, icon: RotateCcw, detail: "Ainda não concluídas" },
    { label: "Tempo de estudo", value: "—", icon: Clock3, detail: "Registre sessões para acompanhar" },
  ];

  return (
    <AppShell>
      <main className="app-content">
        <section className="relative overflow-hidden rounded-2xl bg-[#173b2b] p-6 text-white shadow-lg sm:p-8">
          <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full border-[35px] border-white/5" aria-hidden="true" />
          <p className="eyebrow !text-[#d9c36f]">Seu espaço de preparação</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Olá, {name}.</h1>
          <p className="mt-2 text-sm text-[#d0ddd4]">{role} <span className="mx-1.5 text-white/40">·</span> Um passo de cada vez.</p>
          <Link href="/questoes" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#d9c36f] px-4 font-bold text-[#17231d] no-underline transition hover:bg-[#e6d58f]">
            Continuar estudando <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>

        <section aria-label="Resumo de estudos" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, detail }) => (
            <article key={label} className="surface-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#52635a]">{label}</p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-[#17231d]">{value}</p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f1eb] text-[#244D3B]">
                  <Icon size={20} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-xs text-[#77857e]">{detail}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
          <article className="surface-card p-6 sm:p-7">
            <p className="eyebrow">Próximo passo</p>
            <h2 className="mt-2 text-xl font-bold text-[#17231d]">O que estudar hoje?</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#607068]">
              {uniqueQuestions === 0
                ? "Responda algumas questões para começar a formar seu histórico. Com dados suficientes, poderemos destacar assuntos que merecem mais atenção."
                : "Continue resolvendo questões e revisando seus erros. Suas recomendações ficam mais úteis conforme seu histórico cresce."}
            </p>
            <Link href="/questoes" className="auth-link mt-5 inline-flex items-center gap-2 text-sm no-underline">
              Ir para questões <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </article>
          <article className="surface-card flex flex-col justify-between p-6 sm:p-7">
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff7df] text-[#8a6b0a]">
                <BookOpenCheck size={20} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-[#17231d]">Conteúdo confiável</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#607068]">
                Questões e materiais precisam ter origem verificável e validação antes de entrar no seu desempenho.
              </p>
            </div>
            <a href="https://www.cebraspe.org.br/concursos/pc_pe_26" target="_blank" rel="noreferrer" className="mt-5 text-sm font-bold text-[#244D3B] underline decoration-[#9db6a4] underline-offset-4">
              Consultar página oficial do concurso
            </a>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
