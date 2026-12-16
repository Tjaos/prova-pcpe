import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";

const bodySchema = z.object({
  questionId: z.string().uuid(),
  optionId: z.string().uuid(),
  elapsedSeconds: z.number().int().nonnegative().optional(),
});

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Dados invalidos" }, { status: 400 });

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Nao autenticado" }, { status: 401 });

  const { data, error } = await supabase.rpc("submit_answer", {
    p_question_id: parsed.data.questionId,
    p_option_id: parsed.data.optionId,
    p_elapsed_seconds: parsed.data.elapsedSeconds ?? null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ result: data?.[0] ?? null });
}
