import { redirect } from "next/navigation";
import Link from "next/link";
import { connection } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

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

  const [{ count: attempts }, { count: uniques }, { count: reviews }] = await Promise.all([
    supabase.from("question_attempts").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("question_attempts").select("question_id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("review_schedules").select("*", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

  const name = profile?.name ?? "Estudante";
  const role = profile?.target_role === "delegado" ? "Delegado de Policia" : "Agente de Policia";

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Missao PCPE</p>
          <h1 className="mt-1 text-3xl font-bold">Ola, {name}</h1>
          <p className="mt-1 text-sm font-medium text-[#22C55E]">{role}</p>
        </div>
        <Link href="/questoes" className="rounded-lg bg-[#244D3B] px-4 py-2.5 text-sm font-semibold text-white">
          Resolver questoes
        </Link>
      </header>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Questoes respondidas", attempts ?? 0],
          ["Questoes unicas", uniques ?? 0],
          ["Revisoes pendentes", reviews ?? 0],
          ["Estudo registrado", "0 h"],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border border-slate-200 p-5 dark:border-slate-800 dark:bg-[#181C22]">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 p-6 dark:border-slate-800">
        <h2 className="font-semibold">O que estudar hoje?</h2>
        <p className="mt-2 text-sm text-slate-500">Comece por revisoes pendentes e assuntos ainda nao estudados.</p>
      </section>
    </main>
  );
}
