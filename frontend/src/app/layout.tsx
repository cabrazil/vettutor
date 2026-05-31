import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VetTutor — Gestão Multi-Tenant Inteligente & Analytics Veterinário",
  description: "Plataforma SaaS multi-tenant inovadora para clínicas, pet shops e veterinários com automação preventiva de retornos e lembretes via WhatsApp.",
  icons: {
    icon: "/favicon.ico",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full" suppressHydrationWarning>
      <body className="relative min-h-full bg-background text-foreground antialiased flex flex-col" suppressHydrationWarning>
        {/* Mesh Gradients de Estúdio de Fundo */}
        <div className="mesh-gradient-emerald top-0 left-0" />
        <div className="mesh-gradient-amber bottom-0 right-0" />
        
        {/* Conteúdo da Página */}
        <main className="relative z-10 flex-1 flex flex-col">
          {children}
        </main>
      </body>
    </html>
  );
}
