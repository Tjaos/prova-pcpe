"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { createClient } from "@/lib/supabase/client";

export default function RecoverPasswordPage() {
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);
    const email = String(new FormData(event.currentTarget).get("email"));

    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email);
      if (error) {
        setIsError(true);
        setMessage("Não foi possível enviar o link. Confira o endereço e tente novamente.");
        return;
      }
      setMessage("Se este e-mail estiver cadastrado, você receberá instruções para redefinir a senha.");
    } catch {
      setIsError(true);
      setMessage("Não foi possível conectar ao serviço de autenticação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Recuperar senha" description="Enviaremos um link para o e-mail associado à sua conta.">
      <form onSubmit={submit} className="mt-5">
        <label htmlFor="email" className="auth-field">
          E-mail
          <input id="email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" required />
        </label>
        {message && (
          <p role={isError ? "alert" : "status"} className={`${isError ? "auth-error" : "auth-note"} mt-4`}>
            {message}
          </p>
        )}
        <button type="submit" disabled={loading} className="primary-button auth-submit">
          {loading ? "Enviando..." : "Enviar link de recuperação"}
        </button>
        <p className="mt-5 text-center text-sm text-[#607068]">
          Lembrou a senha? <Link href="/login" className="auth-link">Voltar ao login</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
