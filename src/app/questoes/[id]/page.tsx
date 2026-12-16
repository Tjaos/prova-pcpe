"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Option = { id: string; label: string; text: string };

export default function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("");
  const [stem, setStem] = useState("");
  const [options, setOptions] = useState<Option[]>([]);
  const [selected, setSelected] = useState("");
  const [result, setResult] = useState<{ is_correct: boolean; correct_option_id: string } | null>(null);

  useEffect(() => {
    void params.then(async ({ id: questionId }) => {
      setId(questionId);
      const supabase = createClient();
      const { data: question } = await supabase.from("questions").select("stem").eq("id", questionId).single();
      const { data: questionOptions } = await supabase.from("question_options").select("id,label,text").eq("question_id", questionId).order("sort_order");
      setStem(question?.stem ?? "");
      setOptions(questionOptions ?? []);
    });
  }, [params]);

  async function answer() {
    if (!selected) return;
    const response = await fetch("/api/questions/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: id, optionId: selected }),
    });
    const body = await response.json();
    if (response.ok) setResult(body.result);
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <Link href="/questoes" className="text-sm text-slate-500">Todas as questoes</Link>
      <h1 className="mt-4 text-xl leading-relaxed">{stem || "Carregando..."}</h1>
      <div className="mt-6 space-y-3">
        {options.map((option) => (
          <button
            key={option.id}
            onClick={() => !result && setSelected(option.id)}
            className={`w-full rounded-lg border p-4 text-left ${
              selected === option.id ? "border-[#22C55E] bg-[#22C55E]/10" : ""
            } ${result?.correct_option_id === option.id ? "border-[#22C55E]" : ""}`}
          >
            <strong className="mr-3">{option.label}</strong>{option.text}
          </button>
        ))}
      </div>
      {!result ? (
        <button disabled={!selected} onClick={answer} className="mt-6 rounded-lg bg-[#244D3B] px-5 py-2.5 font-semibold text-white disabled:opacity-40">
          Confirmar resposta
        </button>
      ) : (
        <p role="status" className={`mt-6 font-semibold ${result.is_correct ? "text-[#22C55E]" : "text-[#EF4444]"}`}>
          {result.is_correct ? "Resposta correta" : "Resposta incorreta"}
        </p>
      )}
    </main>
  );
}
