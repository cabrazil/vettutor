import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* 1. Header Premium */}
      <header className="glass-panel mx-auto mt-6 w-full max-w-6xl px-6 py-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          {/* Logo Ícone */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <span className="text-xl font-bold text-white">🐾</span>
          </div>
          <span className="text-2xl font-bold font-display tracking-tight bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
            Vet<span className="text-emerald-400">Tutor</span>
          </span>
        </div>

        {/* Links de Apoio */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
          <a href="#features" className="hover:text-emerald-400 transition-colors">Features</a>
          <a href="#analytics" className="hover:text-emerald-400 transition-colors">Analytics</a>
          <a href="#pricing" className="hover:text-emerald-400 transition-colors">Preços</a>
        </nav>

        {/* Botão Área da Clínica */}
        <div className="flex items-center gap-4">
          <Link 
            href="/login"
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:scale-[1.03]"
          >
            Área da Clínica
          </Link>
        </div>
      </header>

      {/* 2. Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 z-10 text-center max-w-5xl mx-auto">
        {/* Badge Sutil Premium */}
        <div className="glass-panel px-4 py-1.5 text-xs font-semibold text-emerald-400 tracking-wide uppercase mb-6 shadow-sm border-emerald-500/20">
          ✨ Plataforma SaaS Multi-Tenant Veterinária
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold font-display leading-[1.1] tracking-tight bg-gradient-to-b from-white to-slate-300 bg-clip-text text-transparent max-w-4xl mb-6">
          Reduza em até <span className="text-emerald-400">40% a taxa de no-show</span> da sua clínica veterinária
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mb-10 font-normal leading-relaxed">
          Automação de lembretes preventivos de vacinas e retornos diretamente no WhatsApp. Recupere faturamento adormecido com inteligência analítica de engajamento.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto mb-20 justify-center">
          <Link
            href="/login?signup=true"
            className="animate-glow px-8 py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold transition-all flex items-center justify-center gap-2 hover:scale-[1.03]"
          >
            Começar Gratuitamente 🚀
          </Link>
          <Link
            href="/login"
            className="glass-panel px-8 py-4 text-white font-bold hover:bg-white/5 transition-all flex items-center justify-center hover:scale-[1.03]"
          >
            Conhecer Demonstração
          </Link>
        </div>

        {/* 3. Feature Cards Section (Grid) */}
        <section id="features" className="w-full mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="glass-panel p-8 text-left hover:border-emerald-500/20 transition-all hover:translate-y-[-4px]">
            <div className="w-12 h-12 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-xl mb-6">
              💬
            </div>
            <h3 className="text-xl font-bold font-display text-white mb-3">Lembretes por WhatsApp</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Disparos automáticos e interativos. O tutor recebe a notificação e confirma o retorno com um único toque diretamente do celular.
            </p>
          </div>

          {/* Card 2 */}
          <div className="glass-panel p-8 text-left hover:border-emerald-500/20 transition-all hover:translate-y-[-4px]">
            <div className="w-12 h-12 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-xl mb-6">
              📊
            </div>
            <h3 className="text-xl font-bold font-display text-white mb-3">Dashboard de Analytics</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Monitore sua taxa de retenção de clientes, faturamento preventivo recuperado em tempo real e gráficos de crescimento da clínica.
            </p>
          </div>

          {/* Card 3 */}
          <div className="glass-panel p-8 text-left hover:border-emerald-500/20 transition-all hover:translate-y-[-4px]">
            <div className="w-12 h-12 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-xl mb-6">
              📥
            </div>
            <h3 className="text-xl font-bold font-display text-white mb-3">Importação Resiliente</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Migre seus dados de ERPs antigos em lote. Nosso parser resiliente tolera falhas e importa tutores e pets de forma limpa.
            </p>
          </div>
        </section>
      </main>

      {/* 4. Footer */}
      <footer className="glass-panel mx-auto mb-6 w-full max-w-6xl px-6 py-6 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 z-20">
        <div>
          © {new Date().getFullYear()} VetTutor. Todos os direitos reservados.
        </div>
        <div className="flex gap-6 mt-4 md:mt-0">
          <a href="#" className="hover:text-emerald-400 transition-colors">Termos de Uso</a>
          <a href="#" className="hover:text-emerald-400 transition-colors">Política de Privacidade</a>
          <a href="#" className="hover:text-emerald-400 transition-colors">Suporte LGPD</a>
        </div>
      </footer>
    </div>
  );
}
