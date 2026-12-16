export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-6">
      <section className="grid w-full gap-8 md:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.24em] text-[#22C55E]">
            Missao PCPE
          </p>
          <h1 className="text-4xl font-bold leading-tight md:text-6xl">
            Disciplina hoje, aprovacao amanha.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-500 dark:text-slate-300">
            Plataforma privada de estudos para os concursos da Policia Civil de Pernambuco.
          </p>
          <a
            href="/login"
            className="mt-8 inline-flex rounded-lg bg-[#244D3B] px-5 py-3 font-semibold text-white"
          >
            Acessar plataforma
          </a>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#181C22]">
          <h2 className="font-semibold">Cargos contemplados</h2>
          <div className="mt-4 space-y-3">
            <div className="rounded-lg bg-slate-100 p-4 dark:bg-black/20">Agente de Policia</div>
            <div className="rounded-lg bg-slate-100 p-4 dark:bg-black/20">Delegado de Policia</div>
          </div>
        </div>
      </section>
    </main>
  );
}
