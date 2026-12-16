"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validation/auth";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword(parsed.data);
    setLoading(false);
    if (authError) setError(authError.message);
    else router.push("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
      <form onSubmit={submit} className="w-full rounded-xl border border-slate-200 p-6 shadow-lg dark:border-slate-800">
        <h1 className="text-2xl font-bold">Entrar</h1>
        <p className="mt-1 text-sm text-slate-500">Acesse sua area de estudos.</p>
        <label className="mt-6 block text-sm font-medium">E-mail
          <input name="email" type="email" required className="mt-2 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-[#181C22]" />
        </label>
        <label className="mt-4 block text-sm font-medium">Senha
          <input name="password" type="password" required className="mt-2 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-[#181C22]" />
        </label>
        {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
        <button disabled={loading} className="mt-6 w-full rounded-lg bg-[#244D3B] py-2.5 font-semibold text-white">
          {loading ? "Entrando..." : "Entrar"}
        </button>
        <div className="mt-4 flex justify-between text-sm">
          <a href="/cadastro" className="text-[#22C55E]">Criar conta</a>
          <a href="/recuperar-senha" className="text-slate-500">Recuperar senha</a>
        </div>
      </form>
    </main>
  );
}
