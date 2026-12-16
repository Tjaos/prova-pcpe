import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Missão PCPE",
  description: "Disciplina hoje, aprovação amanhã",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
