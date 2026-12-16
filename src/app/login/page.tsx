"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/auth-layout";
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

    try {
      const { error: authError } = await createClient().auth.signInWithPassword(parsed.data);
      if (authError) {
        setError("Não foi possível entrar. Confira o e-mail e a senha e tente novamente.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Não foi possível conectar ao serviço de autenticação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Boas-vindas de volta" description="Entre para continuar sua preparação.">
      <form onSubmit={submit} className="mt-6">
        <label htmlFor="email" className="auth-field">
          E-mail
          <input id="email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" required />
        </label>
        <label htmlFor="password" className="auth-field">
          Senha
          <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Sua senha" required />
        </label>
        {error && <p role="alert" className="auth-error mt-4">{error}</p>}
        <button type="submit" disabled={loading} className="primary-button auth-submit">
          {loading ? "Entrando..." : "Entrar na minha conta"}
        </button>
        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
          <Link href="/cadastro" className="auth-link">Criar conta</Link>
          <Link href="/recuperar-senha" className="text-[#607068] no-underline hover:text-[#244D3B]">Esqueci minha senha</Link>
        </div>
      </form>
    </AuthLayout>
  );
}
