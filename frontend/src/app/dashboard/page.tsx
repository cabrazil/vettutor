"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface RetornoStats {
  total: number;
  pending: number;
  sent: number;
  acknowledged: number;
  expired: number;
  conversionRate: number;
  estimatedRoi: number;
  byType: {
    type: string;
    count: number;
    avgPrice: number;
  }[];
  urgency: {
    overdue: number;
    dueThisWeek: number;
    dueThisMonth: number;
  };
}

interface RetornoItem {
  id: string;
  vertisId: number;
  ownerName: string;
  animalName: string;
  type: string;
  vertisSituation: string;
  status: string;
  phone1: string;
  dueAt: string;
  notes: string | null;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<RetornoStats | null>(null);
  const [recentRetornos, setRecentRetornos] = useState<RetornoItem[]>([]);
  const [clinic, setClinic] = useState<{ name: string; slug: string; plan?: string } | null>(null);
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);

  // Carrega informações locais e busca dados do backend
  useEffect(() => {
    const token = localStorage.getItem("vettutor_token");
    const localClinic = localStorage.getItem("vettutor_clinic");
    const localUser = localStorage.getItem("vettutor_user");

    if (localClinic) setClinic(JSON.parse(localClinic));
    if (localUser) setUser(JSON.parse(localUser));

    if (!token) {
      setClinic({ name: "Clínica Veterinária Vettutor SP", slug: "vettutor-sp" });
      setUser({ name: "Dr. Roberto Santos", email: "roberto@vettutor.com.br", role: "OWNER" });
    }

    const fetchData = async () => {
      try {
        const headers = {
          "Authorization": `Bearer ${token || ""}`,
        };

        // 1. Busca estatísticas analíticas de retornos
        const statsResponse = await fetch("/api-backend/retornos/stats", { headers });
        const statsResult = await statsResponse.json();

        // 2. Busca lista de retornos recentes para a grade de hoje
        const listResponse = await fetch("/api-backend/retornos?page=1&limit=6", { headers });
        const listResult = await listResponse.json();

        if (statsResult.success) {
          setStats(statsResult.data);
        } else {
          setMockStats();
        }

        if (listResult.success && listResult.data?.items) {
          setRecentRetornos(listResult.data.items);
        } else {
          setMockList();
        }
      } catch (err) {
        console.error("Erro ao conectar com API. Usando dados mockados:", err);
        setMockStats();
        setMockList();
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const setMockStats = () => {
    setStats({
      total: 46,
      pending: 44,
      sent: 2,
      acknowledged: 0,
      expired: 0,
      conversionRate: 0,
      estimatedRoi: 0,
      byType: [
        { type: "Vacina", count: 28, avgPrice: 150.00 },
        { type: "Consulta", count: 18, avgPrice: 180.00 }
      ],
      urgency: {
        overdue: 15,
        dueThisWeek: 12,
        dueThisMonth: 19
      }
    });
  };

  const setMockList = () => {
    setRecentRetornos([
      {
        id: "1",
        vertisId: 2563,
        ownerName: "CARLOS EDUARDO SOUZA",
        animalName: "THEO",
        type: "Vacina",
        vertisSituation: "Pendente",
        status: "PENDING",
        phone1: "5511987654321",
        dueAt: "2026-03-07T00:00:00.000Z",
        notes: "REFORÇO ANUAL CONTRA RAIVA - Data máxima da vacina: 07/03/2026"
      },
      {
        id: "2",
        vertisId: 2564,
        ownerName: "CARLOS EDUARDO SOUZA",
        animalName: "THEO",
        type: "Vacina",
        vertisSituation: "Pendente",
        status: "PENDING",
        phone1: "5511987654321",
        dueAt: "2026-03-07T00:00:00.000Z",
        notes: "REFORÇO ANUAL CONTRA V10 - Data máxima da vacina: 07/03/2026"
      },
      {
        id: "3",
        vertisId: 4862,
        ownerName: "PATRICIA LIMA ALVES",
        animalName: "LEONEL MESSI",
        type: "Vacina",
        vertisSituation: "Pendente",
        status: "PENDING",
        phone1: "5511976543210",
        dueAt: "2026-03-31T00:00:00.000Z",
        notes: "REFORÇO ANUAL CONTRA RAIVA - Data máxima da vacina: 31/03/2026"
      },
      {
        id: "4",
        vertisId: 5090,
        ownerName: "ANA BEATRIZ FERREIRA",
        animalName: "TITI",
        type: "Consulta",
        vertisSituation: "Pendente",
        status: "PENDING",
        phone1: "5511954321098",
        dueAt: "2026-04-24T00:00:00.000Z",
        notes: "Retorno de consulta clínica geral"
      },
      {
        id: "5",
        vertisId: 5646,
        ownerName: "FERNANDA COSTA XAVIER",
        animalName: "MEG",
        type: "Consulta",
        vertisSituation: "Pendente",
        status: "PENDING",
        phone1: "5511943210987",
        dueAt: "2026-04-15T00:00:00.000Z",
        notes: "Retorno de consulta - avaliação dermatológica"
      }
    ]);
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  // Calcula a receita total projetada caso todos retornem (Valor de Oportunidade)
  const totalOpportunityValue = stats?.byType?.reduce((sum, item) => sum + (item.count * item.avgPrice), 0) || 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          <p className="text-sm font-semibold text-slate-400">Consolidando métricas do piloto de retornos...</p>
        </div>
      </div>
    );
  }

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
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 text-sm font-semibold border border-emerald-500/20"
            >
              <span>📊</span> Dashboard
            </Link>
            <Link 
              href="/atendimentos"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
            >
              <span>🎧</span> Inbox / Atendimentos
            </Link>
            <Link 
              href="/campanhas"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
            >
              <span>💬</span> Campanhas & Disparos
            </Link>
            <Link 
              href="/dashboard/import"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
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
        {/* Top Header Row */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Controle de Retornos & ROI</h1>
            <p className="text-sm text-slate-400">Notificações preventivas baseadas na grade operacional do Vertis.</p>
          </div>
          
          <div className="flex items-center gap-3">
            {clinic?.name && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900/60 text-xs font-semibold text-slate-300">
                <span>🏥</span>
                <span>{clinic.name}</span>
              </div>
            )}
            <div className="px-4 py-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              ⚡ {user?.role ?? "STAFF"}{clinic?.plan ? ` / ${clinic.plan}` : ""}
            </div>
          </div>
        </header>

        {/* 🌟 3. Top Row: Grid de Indicadores em Cards (KPIs) */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {/* Card 1 - Total de Oportunidades */}
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/40 backdrop-blur flex flex-col justify-between h-40 hover:border-emerald-500/20 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total de Oportunidades</span>
              <span className="text-xl">📋</span>
            </div>
            <div>
              <span className="text-3xl font-extrabold text-white">{stats?.total}</span>
              <p className="text-[10px] text-slate-400 mt-2">Retornos previstos mapeados no Vertis</p>
            </div>
          </div>

          {/* Card 2 - Lembretes Pendentes */}
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/40 backdrop-blur flex flex-col justify-between h-40 hover:border-emerald-500/20 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Lembretes Pendentes</span>
              <span className="text-xl">🔔</span>
            </div>
            <div>
              <span className="text-3xl font-extrabold text-amber-400">{stats?.pending}</span>
              <p className="text-[10px] text-slate-400 mt-2">Aguardando disparo via WhatsApp</p>
            </div>
          </div>

          {/* Card 3 - ROI Confirmado */}
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/40 backdrop-blur flex flex-col justify-between h-40 hover:border-emerald-500/20 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">ROI Real Recuperado</span>
              <span className="text-xl">💰</span>
            </div>
            <div>
              <span className="text-2xl font-extrabold text-emerald-400">R$ {(stats?.estimatedRoi ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <p className="text-[10px] text-emerald-400/80 mt-2">✨ Conversão direta ({stats?.conversionRate ?? 0}% confirmados)</p>
            </div>
          </div>

          {/* Card 4 - Valor de Receita Potencial */}
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/40 backdrop-blur flex flex-col justify-between h-40 hover:border-emerald-500/20 transition-all">
            <div className="flex justify-between items-start">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Receita Potencial</span>
              <span className="text-xl">💎</span>
            </div>
            <div>
              <span className="text-2xl font-extrabold text-white">R$ {(totalOpportunityValue ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <p className="text-[10px] text-slate-400 mt-2">Soma total de preços configurados</p>
            </div>
          </div>
        </section>

        {/* 🌟 Middle Row: Urgência e Distribuição por Tipo */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Alertas de Urgência Operacional */}
          <div className="lg:col-span-1 p-6 rounded-2xl border border-slate-800 bg-slate-900/30 backdrop-blur flex flex-col justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <span>⚠️</span> Alertas de Vencimento
            </h3>
            
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/20 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-red-400 block uppercase">Atrasados (Vencidos)</span>
                  <span className="text-[10px] text-slate-400">Devem ser priorizados imediatamente</span>
                </div>
                <span className="text-2xl font-extrabold text-red-500 animate-pulse">{stats?.urgency?.overdue ?? 0}</span>
              </div>

              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-amber-400 block uppercase">Vencendo esta semana</span>
                  <span className="text-[10px] text-slate-400">Excelente momento para lembrar</span>
                </div>
                <span className="text-2xl font-extrabold text-amber-400">{stats?.urgency?.dueThisWeek ?? 0}</span>
              </div>

              <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-blue-400 block uppercase">Vencendo este mês</span>
                  <span className="text-[10px] text-slate-400">Nutrição de carteira preventiva</span>
                </div>
                <span className="text-2xl font-extrabold text-blue-400">{stats?.urgency?.dueThisMonth ?? 0}</span>
              </div>
            </div>
          </div>

          {/* Gráfico de Distribuição por Procedimento */}
          <div className="lg:col-span-2 p-6 rounded-2xl border border-slate-800 bg-slate-900/30 backdrop-blur">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-6 flex items-center gap-2">
              <span>🍕</span> Distribuição por Procedimento & Valores
            </h3>

            <div className="flex flex-col gap-5">
              {stats?.byType?.map((item, idx) => {
                const colors = [
                  "from-emerald-500 to-teal-400",
                  "from-blue-500 to-indigo-400",
                  "from-violet-500 to-purple-400"
                ];
                const bgColors = ["bg-emerald-500/10", "bg-blue-500/10", "bg-violet-500/10"];
                const textColors = ["text-emerald-400", "text-blue-400", "text-violet-400"];
                
                const percentage = (stats?.total ?? 0) > 0 ? Math.round((item.count / (stats?.total ?? 1)) * 100) : 0;
                
                return (
                  <div key={item.type} className="flex flex-col gap-2">
                    <div className="flex justify-between items-center text-xs font-semibold">
                      <span className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded bg-gradient-to-tr ${colors[idx % colors.length]}`} />
                        <span className="text-white">{item.type}</span>
                        <span className="text-slate-500">({item.count} animais)</span>
                      </span>
                      <span className="text-slate-300">
                        Preço Médio: <span className="text-slate-100 font-bold">R$ {item.avgPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> | Valor Total: <span className="text-white font-bold">R$ {(item.count * item.avgPrice).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </span>
                    </div>

                    <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                      <div 
                        className={`h-full rounded-full bg-gradient-to-r ${colors[idx % colors.length]} transition-all duration-1000`} 
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 🌟 4. Bottom Row: Tabela de Atividades de Lembretes */}
        <section className="p-6 rounded-2xl border border-slate-800 bg-slate-900/20 backdrop-blur">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">Retornos Mapeados do Vertis</h3>
              <p className="text-xs text-slate-500">Campanha piloto e grade operacional ativa.</p>
            </div>
            
            <Link 
              href="/campanhas"
              className="px-4 py-2 text-xs font-bold rounded-lg border border-slate-700 hover:bg-white/5 text-white transition-all"
            >
              Ir para Tela de Disparos 💬
            </Link>
          </div>

          {/* Tabela de Lembretes */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 px-4">Paciente (Pet / Tutor)</th>
                  <th className="py-4 px-4">Procedimento</th>
                  <th className="py-4 px-4">Telefone</th>
                  <th className="py-4 px-4">Vencimento</th>
                  <th className="py-4 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {recentRetornos.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.01] transition-all">
                    <td className="py-4 px-4 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-xs">
                        {item.type === "Vacina" ? "🐕" : "🐈"}
                      </div>
                      <div>
                        <h5 className="font-semibold text-white">{item.animalName}</h5>
                        <p className="text-[10px] text-slate-500">Tutor: {item.ownerName}</p>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-medium text-slate-200 block">{item.type}</span>
                      <span className="text-[10px] text-slate-500 block truncate max-w-xs">{item.notes}</span>
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold text-slate-400">
                      {item.phone1.replace("55", "")}
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-slate-300">
                      {new Date(item.dueAt).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
