"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BookOpen, CircleHelp, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const navigation = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/conteudos", label: "Conteúdos", icon: BookOpen },
  { href: "/questoes", label: "Questões", icon: CircleHelp },
];

function NavigationLinks() {
  const pathname = usePathname();

  return (
    <>
      {navigation.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className="app-nav-link"
            aria-current={active ? "page" : undefined}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [logoutError, setLogoutError] = useState("");

  async function logout() {
    setLogoutError("");
    const { error } = await createClient().auth.signOut();
    if (error) {
      setLogoutError("Não foi possível encerrar a sessão. Tente novamente.");
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Navegação principal">
        <Link href="/dashboard" className="auth-brand-mark text-[#173b2b] no-underline">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#244D3B] text-white">
            <ShieldCheck size={23} aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base">Missão PCPE</span>
            <span className="mt-0.5 block text-xs font-medium text-[#68766e]">Disciplina hoje, aprovação amanhã</span>
          </span>
        </Link>
        <p className="eyebrow mt-10 mb-3 px-3">Estudos</p>
        <nav className="grid gap-1">
          <NavigationLinks />
        </nav>
        <div className="mt-auto rounded-xl bg-[#f3f6f3] p-4">
          <BookOpen size={19} className="text-[#244D3B]" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-[#23372b]">Seu ritmo, sua missão</p>
          <p className="mt-1 text-xs leading-relaxed text-[#607068]">
            Estude com constância e acompanhe seu progresso.
          </p>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="flex items-center gap-2 md:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#244D3B] text-white">
              <ShieldCheck size={20} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold text-[#173b2b]">Missão PCPE</span>
          </div>
          <div className="hidden text-sm text-[#607068] md:block">
            Preparação focada para a Polícia Civil de Pernambuco
          </div>
          <div className="ml-auto flex items-center gap-3">
            {logoutError && <span role="alert" className="text-xs text-[#b42318]">{logoutError}</span>}
            <button
              type="button"
              onClick={logout}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#dce5de] bg-white px-3 text-sm font-semibold text-[#405348] transition hover:border-[#9eb2a3] hover:text-[#173b2b]"
            >
              <LogOut size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>
        {children}
      </div>

      <nav className="app-mobile-nav" aria-label="Navegação móvel">
        <NavigationLinks />
      </nav>
    </div>
  );
}
