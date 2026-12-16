import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const bodySchema = z.object({
  questionId: z.string().uuid(),
  optionId: z.string().uuid(),
  elapsedSeconds: z.number().int().nonnegative().optional(),
});

export async function POST(request: NextRequest) {
  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return NextResponse.json({ error: "O corpo da solicitação não é um JSON válido." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(requestBody);
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Nao autenticado" }, { status: 401 });

  const { data, error } = await supabase.rpc("submit_answer", {
    p_question_id: parsed.data.questionId,
    p_option_id: parsed.data.optionId,
    p_elapsed_seconds: parsed.data.elapsedSeconds ?? null,
  });

  if (error) {
    const messages: Record<string, string> = {
      "answer key not confirmed": "O gabarito desta questão ainda não foi confirmado.",
      "answer explanation not available": "As justificativas desta questão ainda não estão disponíveis.",
      "option does not belong to question": "A alternativa enviada não pertence a esta questão.",
      "question unavailable": "Esta questão não está disponível para resposta.",
      "authentication required": "Sua sessão expirou. Entre novamente.",
    };
    const message =
      Object.entries(messages).find(([key]) => error.message.includes(key))?.[1] ??
      "Não foi possível registrar sua resposta. Tente novamente.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  return NextResponse.json({ result: data?.[0] ?? null });
}
