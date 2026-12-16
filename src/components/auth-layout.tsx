import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="auth-page">
      <section className="auth-brand">
        <Link href="/" className="auth-brand-mark no-underline">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10">
            <ShieldCheck size={25} aria-hidden="true" />
          </span>
          <span className="text-lg">Missão PCPE</span>
        </Link>
        <div className="auth-brand-copy">
          <p className="eyebrow !text-[#d6bb68]">Preparação com propósito</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight md:text-5xl">
            Disciplina hoje,
            <br />
            aprovação amanhã.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed">
            Um espaço de estudos individual, organizado para a sua jornada até a Polícia Civil de Pernambuco.
          </p>
        </div>
        <p className="auth-brand-foot text-xs text-[#b6c8bc]">
          Plataforma privada de estudos · PCPE 2026
        </p>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <p className="eyebrow">Área do estudante</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#17231d]">{title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#607068]">{description}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
