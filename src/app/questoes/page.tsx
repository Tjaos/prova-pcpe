import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function QuestionsPage() {
  await connection();
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: questions } = await supabase
    .from("questions")
    .select("id, stem, subjects(name)")
    .eq("status", "valid")
    .limit(50);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Questoes</h1>
        <a href="/dashboard" className="text-sm text-slate-500">Voltar ao dashboard</a>
      </div>
      {!questions?.length ? (
        <div className="mt-8 rounded-xl border border-dashed p-10 text-center">
          <h2 className="font-semibold">Nenhuma questao disponivel</h2>
          <p className="mt-2 text-sm text-slate-500">Importe provas verificadas no painel administrativo.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {questions.map((question) => (
            <a key={question.id} href={`/questoes/${question.id}`} className="block rounded-xl border p-5 hover:border-[#22C55E]">
              <p className="text-xs text-slate-500">{question.subjects?.[0]?.name ?? "Disciplina"}</p>
              <p className="mt-2">{question.stem || "Enunciado nao publicado"}</p>
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
