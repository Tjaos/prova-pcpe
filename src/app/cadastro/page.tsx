"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { createClient } from "@/lib/supabase/client";
import { signUpSchema } from "@/lib/validation/auth";

export default function SignUpPage() {
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);
    const form = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: String(form.get("name")),
      email: String(form.get("email")),
      password: String(form.get("password")),
      role: String(form.get("role")),
    });

    if (!parsed.success) {
      setIsError(true);
      setMessage(parsed.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      const { error } = await createClient().auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { name: parsed.data.name, role: parsed.data.role },
        },
      });

      if (error) {
        setIsError(true);
        setMessage("Não foi possível criar a conta. Confira se seu e-mail está autorizado e tente novamente.");
        return;
      }

      setMessage("Cadastro iniciado. Acesse seu e-mail para confirmar a conta e depois entre na plataforma.");
    } catch {
      setIsError(true);
      setMessage("Não foi possível conectar ao serviço de autenticação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Criar sua conta" description="Seu acesso é individual e restrito a estudantes autorizados.">
      <form onSubmit={submit} className="mt-5">
        <label htmlFor="name" className="auth-field">
          Nome completo
          <input id="name" name="name" autoComplete="name" placeholder="Como podemos chamar você?" required />
        </label>
        <label htmlFor="email" className="auth-field">
          E-mail autorizado
          <input id="email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" required />
        </label>
        <label htmlFor="password" className="auth-field">
          Senha
          <input id="password" name="password" type="password" autoComplete="new-password" placeholder="Pelo menos 6 caracteres" minLength={6} required />
        </label>
        <label htmlFor="role" className="auth-field">
          Cargo pretendido
          <select id="role" name="role" defaultValue="agente">
            <option value="agente">Agente de Polícia</option>
            <option value="escrivao">Escrivão de Polícia</option>
            <option value="delegado">Delegado de Polícia</option>
          </select>
        </label>
        {message && (
          <p role={isError ? "alert" : "status"} className={`${isError ? "auth-error" : "auth-note"} mt-4`}>
            {message}
          </p>
        )}
        <button type="submit" disabled={loading} className="primary-button auth-submit">
          {loading ? "Criando conta..." : "Criar conta"}
        </button>
        <p className="mt-5 text-center text-sm text-[#607068]">
          Já tem uma conta? <Link href="/login" className="auth-link">Entrar</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
