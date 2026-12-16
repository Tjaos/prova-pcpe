"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function RecoverPasswordPage() {
  const [message, setMessage] = useState("");
  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-6">
      <form onSubmit={(event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        void createClient().auth.resetPasswordForEmail(email).then(({ error }) =>
          setMessage(error ? error.message : "Verifique seu e-mail."),
        );
      }} className="w-full rounded-xl border p-6">
        <h1 className="text-2xl font-bold">Recuperar senha</h1>
        <label className="mt-6 block text-sm font-medium">E-mail
          <input name="email" type="email" required className="mt-2 w-full rounded-lg border px-3 py-2" />
        </label>
        {message && <p className="mt-4 text-sm" role="status">{message}</p>}
        <button className="mt-6 w-full rounded-lg bg-[#244D3B] py-2.5 font-semibold text-white">Enviar link</button>
      </form>
    </main>
  );
}
