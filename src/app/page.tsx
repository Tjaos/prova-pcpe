import Link from "next/link";
import { ArrowRight, BookOpenCheck, ChartNoAxesCombined, ShieldCheck } from "lucide-react";

const highlights = [
  {
    icon: BookOpenCheck,
    title: "Estudo organizado",
    description: "Acompanhe questões e seus próximos passos em um só lugar.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Progresso individual",
    description: "Seu histórico de estudos é privado e ligado à sua conta.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f3f6f3]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3 text-[#173b2b] no-underline">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#244D3B] text-white">
            <ShieldCheck size={23} aria-hidden="true" />
          </span>
          <span className="font-bold">Missão PCPE</span>
        </Link>
        <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-bold text-[#244D3B] transition hover:bg-[#e8f1eb]">
          Entrar
        </Link>
      </header>

      <section className="relative isolate overflow-hidden bg-[#10271d]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_15%,rgba(201,162,39,0.2),transparent_35%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.15fr_0.85fr] md:py-24">
          <div className="text-white">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#e2d194]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c9a227]" />
              SUA JORNADA COMEÇA AQUI
            </span>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
              Disciplina hoje,
              <br />
              <span className="text-[#d9c36f]">aprovação amanhã.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#c5d2ca] sm:text-lg">
              Uma plataforma privada para organizar sua preparação para a Polícia Civil de Pernambuco.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="primary-button min-h-12 px-5">
                Acessar meus estudos <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/cadastro" className="inline-flex min-h-12 items-center rounded-lg border border-white/25 px-5 font-semibold text-white no-underline transition hover:bg-white/10">
                Criar conta autorizada
              </Link>
            </div>
            <p className="mt-5 text-xs text-[#b1c2b7]">Acesso restrito a estudantes autorizados.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
            {highlights.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className={`rounded-2xl border border-white/10 p-5 text-white shadow-xl ${
                  index === 0 ? "bg-white/10 md:translate-x-5" : "bg-[#1c3d2c]/80"
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d9c36f]/15 text-[#e0ca73]">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-bold">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#c5d2ca]">{description}</p>
              </article>
            ))}
            <p className="text-xs leading-relaxed text-[#b1c2b7] sm:col-span-2 md:col-span-1 md:px-5">
              Conteúdos e questões são identificados conforme sua origem e validação. Materiais oficiais devem ter fonte verificável.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[#dce5de] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="eyebrow">Perfis de preparação</p>
            <h2 className="mt-2 text-xl font-bold text-[#17231d]">Dois cargos, um plano feito para você</h2>
            <p className="mt-2 text-sm text-[#607068]">Agente de Polícia ou Delegado de Polícia.</p>
          </div>
          <Link href="/cadastro" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-lg bg-[#e8f1eb] px-4 text-sm font-bold text-[#214b35] no-underline transition hover:bg-[#dcebe1] sm:self-auto">
            Começar <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
