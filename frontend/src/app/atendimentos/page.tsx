"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface ChatSession {
  id: string;
  retornoId: string;
  clinicId: string;
  phone: string;
  currentState: string;
  paused: boolean;
  createdAt: string;
  updatedAt: string;
  retorno: {
    ownerName: string;
    animalName: string;
    type: string;
    dueAt: string;
  };
}

export default function AtendimentosPage() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [clinic, setClinic] = useState<{ name: string; slug: string; plan?: string } | null>(null);
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const pathname = usePathname();

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem("vettutor_token");
      const headers = { "Authorization": `Bearer ${token || ""}` };
      const response = await fetch("/api-backend/whatsapp/sessions", { headers });
      const result = await response.json();
      if (result.success) {
        setSessions(result.data);
      }
    } catch (err) {
      console.error("Erro ao buscar sessões:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const localClinic = localStorage.getItem("vettutor_clinic");
    const localUser = localStorage.getItem("vettutor_user");
    if (localClinic) setClinic(JSON.parse(localClinic));
    if (localUser) setUser(JSON.parse(localUser));

    if (!localStorage.getItem("vettutor_token")) {
      setClinic({ name: "Clínica Veterinária Vettutor SP", slug: "vettutor-sp" });
      setUser({ name: "Dr. Roberto Santos", email: "roberto@vettutor.com.br", role: "OWNER" });
    }

    fetchSessions();
    // Auto-refresh a cada 5 segundos
    const interval = setInterval(fetchSessions, 5000);
    return () => clearInterval(interval);
  }, []);

  const handlePauseToggle = async (sessionId: string, currentPausedState: boolean) => {
    try {
      // Optimistic UI update
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, paused: !currentPausedState } : s))
      );

      const token = localStorage.getItem("vettutor_token");
      const headers = {
        "Authorization": `Bearer ${token || ""}`,
        "Content-Type": "application/json",
      };
      await fetch(`/api-backend/whatsapp/sessions/${sessionId}/pause`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ paused: !currentPausedState }),
      });
    } catch (err) {
      console.error("Erro ao pausar sessão:", err);
      // Revert in case of failure
      fetchSessions();
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const getStatusBadge = (state: string) => {
    switch (state) {
      case "AWAITING_CONFIRMATION":
        return <span className="px-2 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-md text-xs font-bold">Aguardando Resposta</span>;
      case "AWAITING_SLOT":
        return <span className="px-2 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-md text-xs font-bold">Escolhendo Horário</span>;
      case "RESERVING":
        return <span className="px-2 py-1 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-md text-xs font-bold animate-pulse">Confirmando Reserva (60s)</span>;
      default:
        return <span className="px-2 py-1 bg-slate-500/10 text-slate-400 border border-slate-500/20 rounded-md text-xs font-bold">{state}</span>;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* 1. Sidebar Lateral Premium */}
      <aside className="w-64 border-r border-slate-800 bg-slate-950/80 backdrop-blur-md flex flex-col justify-between p-6 z-20 shrink-0">
        <div className="flex flex-col gap-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <span className="text-sm">🐾</span>
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              Vet<span className="text-emerald-400">Tutor</span>
            </span>
          </div>

          {/* Links de Navegação */}
          <nav className="flex flex-col gap-2">
            <Link 
              href="/dashboard"
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${pathname === "/dashboard" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
            >
              <span>📊</span> Dashboard
            </Link>
            <Link 
              href="/atendimentos"
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${pathname === "/atendimentos" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
            >
              <span>🎧</span> Inbox / Atendimentos
            </Link>
            <Link 
              href="/campanhas"
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${pathname === "/campanhas" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
            >
              <span>💬</span> Campanhas & Disparos
            </Link>
            <Link 
              href="/dashboard/import"
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${pathname === "/dashboard/import" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
            >
              <span>📥</span> Importar CSV Vertis
            </Link>
          </nav>
        </div>

        {/* Informações do Profissional Logado / Logout */}
        <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-xs text-emerald-400 font-bold">
              {user?.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <h4 className="text-xs font-bold text-white truncate">{user?.name}</h4>
              <p className="text-[10px] text-slate-300/60 font-medium truncate">{clinic?.name}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-wider transition-all"
          >
            Sair do Painel
          </button>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <main className="flex-1 p-8 overflow-y-auto z-10 max-w-7xl mx-auto w-full">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              Inbox de Atendimentos 🎧
            </h1>
            <p className="text-sm text-slate-400 mt-2">Monitore as conversas do Chatbot em tempo real e assuma o controle quando necessário.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-lg border border-slate-800 bg-slate-900 text-xs font-bold text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block mr-2 animate-pulse"></span>
              {sessions.length} Conversas Ativas
            </div>
          </div>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/20 backdrop-blur">
            <div className="text-4xl mb-4">📭</div>
            <h3 className="text-lg font-bold text-white mb-2">Nenhum atendimento ativo</h3>
            <p className="text-slate-400 text-sm">Todos os disparos foram respondidos ou estão aguardando o primeiro contato.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map((session) => (
              <div 
                key={session.id} 
                className={`p-5 rounded-2xl border transition-all ${session.paused ? "bg-slate-900 border-red-500/30" : "bg-slate-900/40 border-slate-800 hover:border-emerald-500/30"}`}
              >
                {/* Header do Card */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${session.paused ? "bg-red-500/10 text-red-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                      {session.paused ? "✋" : "🤖"}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white leading-tight">{session.retorno.ownerName}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <span>📱</span> +{session.phone}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status e Contexto */}
                <div className="mb-5 space-y-3">
                  <div className="p-3 rounded-xl bg-black/20 border border-slate-800 flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Pet e Procedimento</span>
                    </div>
                    <p className="text-sm font-medium text-slate-300">
                      <span className="text-white font-bold">{session.retorno.animalName}</span> • {session.retorno.type}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Status do Bot</span>
                    {getStatusBadge(session.currentState)}
                  </div>
                  
                  <div className="flex justify-between items-center text-[10px] text-slate-500">
                    <span>Última interação:</span>
                    <span>{new Date(session.updatedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                </div>

                {/* Handoff Toggle */}
                <div className="pt-4 border-t border-slate-800">
                  <button
                    onClick={() => handlePauseToggle(session.id, session.paused)}
                    className={`w-full py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      session.paused 
                        ? "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20" 
                        : "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
                    }`}
                  >
                    {session.paused ? (
                      <><span>▶️</span> Retomar Chatbot</>
                    ) : (
                      <><span>✋</span> Pausar para Atender</>
                    )}
                  </button>
                  <p className="text-center text-[9px] text-slate-500 mt-2">
                    {session.paused 
                      ? "Chatbot pausado. Você está no controle da conversa." 
                      : "Bot controlando a conversa via WhatsApp."}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
