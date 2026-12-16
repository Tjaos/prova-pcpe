"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { signUpSchema } from "@/lib/validation/auth";

export default function SignUpPage() {
  const [message, setMessage] = useState("");

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
      <form onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const parsed = signUpSchema.safeParse({
          name: String(form.get("name")),
          email: String(form.get("email")),
          password: String(form.get("password")),
          role: String(form.get("role")),
        });
        if (!parsed.success) {
          setMessage(parsed.error.issues[0].message);
          return;
        }
        void createClient().auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { data: { name: parsed.data.name, role: parsed.data.role } },
        }).then(({ error }) => setMessage(error ? error.message : "Conta criada. Verifique seu e-mail."));
      }} className="w-full rounded-xl border border-slate-200 p-6 shadow-lg dark:border-slate-800">
        <h1 className="text-2xl font-bold">Criar conta</h1>
        <label className="mt-6 block text-sm font-medium">Nome
          <input name="name" required className="mt-2 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-[#181C22]" />
        </label>
        <label className="mt-4 block text-sm font-medium">E-mail
          <input name="email" type="email" required className="mt-2 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-[#181C22]" />
        </label>
        <label className="mt-4 block text-sm font-medium">Senha
          <input name="password" type="password" required className="mt-2 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-[#181C22]" />
        </label>
        <label className="mt-4 block text-sm font-medium">Cargo pretendido
          <select name="role" className="mt-2 w-full rounded-lg border px-3 py-2 dark:border-slate-700 dark:bg-[#181C22]">
            <option value="agente">Agente de Policia</option>
            <option value="delegado">Delegado de Policia</option>
          </select>
        </label>
        {message && <p role="status" className="mt-4 text-sm">{message}</p>}
        <button className="mt-6 w-full rounded-lg bg-[#244D3B] py-2.5 font-semibold text-white">Criar conta</button>
      </form>
    </main>
  );
}
