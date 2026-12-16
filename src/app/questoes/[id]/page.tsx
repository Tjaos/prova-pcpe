"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import { z } from "zod";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/client";

type Option = { id: string; label: string; text: string };
const answerResultSchema = z.object({
  is_correct: z.boolean(),
  correct_option_id: z.string().uuid(),
  selected_explanation: z.string().min(1),
  correct_explanation: z.string().min(1),
});
type AnswerResult = z.infer<typeof answerResultSchema>;

export default function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("");
  const [stem, setStem] = useState("");
  const [options, setOptions] = useState<Option[]>([]);
  const [selected, setSelected] = useState("");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void params.then(async ({ id: questionId }) => {
      if (active) setId(questionId);
      try {
        const supabase = createClient();
        const [questionResponse, optionsResponse] = await Promise.all([
          supabase.from("questions").select("stem").eq("id", questionId).single(),
          supabase.from("question_options").select("id,label,text").eq("question_id", questionId).order("sort_order"),
        ]);
        if (questionResponse.error || optionsResponse.error) {
          throw new Error("Não foi possível carregar esta questão.");
        }
        if (!active) return;
        setStem(questionResponse.data.stem ?? "");
        setOptions(optionsResponse.data ?? []);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Ocorreu um erro ao carregar a questão.");
        }
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [params]);

  async function answer() {
    if (!selected || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/questions/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: id, optionId: selected }),
      });
      const body = await response.json();
      const parsedResult = answerResultSchema.safeParse(body.result);
      if (!response.ok || !parsedResult.success) {
        setError(body.error ?? "O resultado recebido não está completo. Tente novamente.");
        return;
      }
      setResult(parsedResult.data);
    } catch {
      setError("Falha de conexão ao enviar sua resposta. Verifique a internet e tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <main className="app-content">
        <Link href="/questoes" className="inline-flex items-center gap-2 text-sm font-semibold text-[#52635a] no-underline hover:text-[#244D3B]">
          <ArrowLeft size={16} aria-hidden="true" /> Voltar ao banco
        </Link>

        <section className="surface-card mt-5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6ece7] bg-[#fbfcfb] px-5 py-4 sm:px-7">
            <div>
              <p className="eyebrow">Resolução de questão</p>
              <p className="mt-1 text-xs text-[#77857e]">Sua resposta só será avaliada após a confirmação.</p>
            </div>
            <span className="rounded-full bg-[#e8f1eb] px-3 py-1 text-xs font-bold text-[#244D3B]">
              Múltipla escolha
            </span>
          </div>

          <div className="p-5 sm:p-7">
            {loading ? (
              <div className="space-y-3" aria-label="Carregando questão">
                <div className="h-4 w-11/12 animate-pulse rounded bg-[#e8eeea]" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-[#e8eeea]" />
                <div className="h-4 w-3/5 animate-pulse rounded bg-[#e8eeea]" />
              </div>
            ) : error && !stem ? (
              <p role="alert" className="auth-error">{error}</p>
            ) : !stem ? (
              <p className="text-sm text-[#607068]">O enunciado desta questão não está disponível.</p>
            ) : (
              <>
                <h1 className="max-w-3xl whitespace-pre-wrap text-base font-medium leading-8 text-[#1d2b22] sm:text-lg">
                  {stem}
                </h1>
                <div className="mt-7 space-y-3" role="group" aria-label="Alternativas">
                  {options.map((option) => {
                    const isCorrect = result?.correct_option_id === option.id;
                    const isSelected = selected === option.id;
                    const stateClass = result
                      ? isCorrect
                        ? "border-[#2b7650] bg-[#edf7f0] text-[#173b2b]"
                        : isSelected
                          ? "border-[#c94135] bg-[#fff3f1] text-[#76231d]"
                          : "border-[#e2e8e3] bg-white text-[#52635a]"
                      : isSelected
                        ? "border-[#2b7650] bg-[#edf7f0] text-[#173b2b] ring-2 ring-[#2b7650]/10"
                        : "border-[#dce5de] bg-white text-[#26372d] hover:border-[#9eb2a3] hover:bg-[#fbfcfb]";

                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => !result && setSelected(option.id)}
                        disabled={Boolean(result)}
                        aria-pressed={isSelected}
                        className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left leading-relaxed transition ${stateClass}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                          {option.label}
                        </span>
                        <span className="pt-0.5 text-sm sm:text-base">{option.text}</span>
                        {result && isCorrect && <CircleCheck size={19} className="ml-auto mt-1 shrink-0 text-[#267348]" aria-label="Alternativa correta" />}
                        {result && isSelected && !isCorrect && <CircleX size={19} className="ml-auto mt-1 shrink-0 text-[#b42318]" aria-label="Sua alternativa" />}
                      </button>
                    );
                  })}
                </div>
                {!options.length && !error && (
                  <p className="mt-5 text-sm text-[#607068]">As alternativas ainda não foram cadastradas.</p>
                )}
              </>
            )}

            {error && stem && <p role="alert" className="auth-error mt-5">{error}</p>}

            {result ? (
              <>
                <div role="status" className={`mt-6 flex items-start gap-3 rounded-xl p-4 ${result.is_correct ? "bg-[#edf7f0] text-[#1c5636]" : "bg-[#fff3f1] text-[#8f2119]"}`}>
                  {result.is_correct ? <CircleCheck size={20} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CircleX size={20} className="mt-0.5 shrink-0" aria-hidden="true" />}
                  <div>
                    <p className="font-bold">{result.is_correct ? "Resposta correta!" : "Resposta incorreta"}</p>
                    <p className="mt-1 text-sm">
                      {result.is_correct ? "Sua tentativa foi salva no histórico." : "A alternativa correta está destacada. Sua tentativa foi salva no histórico."}
                    </p>
                  </div>
                </div>
                <section className="mt-5 rounded-xl border border-[#dce5de] bg-white p-4 sm:p-5">
                  <h2 className="font-bold text-[#20372a]">
                    Justificativa da alternativa {options.find((option) => option.id === selected)?.label}
                  </h2>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#52635a]">
                    {result.selected_explanation}
                  </p>
                </section>
                {!result.is_correct && (
                  <section className="mt-3 rounded-xl border border-[#b9d8c3] bg-[#edf7f0] p-4 sm:p-5">
                    <h2 className="font-bold text-[#1c5636]">
                      Por que a alternativa {options.find((option) => option.id === result.correct_option_id)?.label} está correta
                    </h2>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#315b40]">
                      {result.correct_explanation}
                    </p>
                  </section>
                )}
              </>
            ) : (
              <button
                type="button"
                disabled={!selected || !options.length || loading || submitting}
                onClick={answer}
                className="primary-button mt-6 min-w-48"
              >
                {submitting && <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />}
                {submitting ? "Verificando..." : "Confirmar resposta"}
              </button>
            )}
          </div>
        </section>
      </main>
    </AppShell>
  );
}
