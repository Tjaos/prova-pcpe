import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, CircleHelp, ExternalLink, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function QuestionsPage() {
  await connection();
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: questions, error } = await supabase
    .from("questions")
    .select("id, stem, source_name, source_year, source_number, origin, subjects(name)")
    .eq("status", "valid")
    .limit(50);

  return (
    <AppShell>
      <main className="app-content">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Prática com propósito</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#17231d]">Banco de questões</h1>
            <p className="mt-2 text-sm text-[#607068]">Resolva, acompanhe seu histórico e revise o que aprendeu.</p>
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

        {error ? (
          <div role="alert" className="mt-6 rounded-xl border border-[#f1c5c1] bg-[#fff4f3] p-5 text-sm text-[#8f2119]">
            Não foi possível carregar as questões agora. Atualize a página ou tente novamente mais tarde.
          </div>
        ) : !questions?.length ? (
          <section className="surface-card mt-6 px-6 py-12 text-center sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8f1eb] text-[#244D3B]">
              <CircleHelp size={27} aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-bold text-[#17231d]">Seu banco está começando</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#607068]">
              Ainda não há questões validadas cadastradas. Enquanto isso, consulte as provas e comunicados diretamente na página oficial do concurso.
            </p>
            <a
              href="https://www.cebraspe.org.br/concursos/pc_pe_26"
              target="_blank"
              rel="noreferrer"
              className="primary-button mt-6"
            >
              Acessar materiais oficiais <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <p className="mx-auto mt-5 max-w-xl text-xs leading-relaxed text-[#77857e]">
              A reprodução integral de bancos protegidos exige licença. A plataforma pode armazenar questões originais ou materiais cuja utilização esteja autorizada, além de metadados e links oficiais.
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
