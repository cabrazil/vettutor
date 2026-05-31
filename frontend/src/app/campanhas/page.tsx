"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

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
  nomUnidOper: string | null;
  codUnidOper: number | null;
}

interface Unidade {
  cod: number;
  nome: string;
}

// Mapeamento de status internos → exibição em pt-BR
const STATUS_MAP: Record<string, { label: string; classes: string }> = {
  PENDING:      { label: "Pendente",    classes: "bg-amber-500/10 border border-amber-500/20 text-amber-400" },
  SENT:         { label: "Enviado",     classes: "bg-blue-500/10 border border-blue-500/20 text-blue-400" },
  ACKNOWLEDGED: { label: "Agendado",  classes: "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" },
  EXPIRED:      { label: "Expirado",    classes: "bg-red-500/10 border border-red-500/20 text-red-400" },
  CANCELLED:    { label: "Cancelado",   classes: "bg-slate-700/40 border border-slate-600/30 text-slate-400" },
};

export default function CampanhasPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<RetornoItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Filtros
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [typeFilter, setTypeFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("MONTH");
  const [unidadeFilter, setUnidadeFilter] = useState(""); // cod_unid_oper
  const [unidades, setUnidades] = useState<Unidade[]>([]); // filiais disponíveis
  
  // Paginação
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  
  // Feedback
  const [sending, setSending] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Busca dados da API
  const fetchRetornos = async (targetPage = page) => {
    setLoading(true);
    const token = localStorage.getItem("vettutor_token");
    try {
      const queryParams = new URLSearchParams({
        page: targetPage.toString(),
        limit: "50",
        ...(statusFilter && statusFilter !== "ALL" && { status: statusFilter }),
        ...(typeFilter && { type: typeFilter }),
        ...(search && { search }),
        ...(periodFilter && periodFilter !== "ALL" && { period: periodFilter }),
        ...(unidadeFilter && { codUnidOper: unidadeFilter }),
      });

      const response = await fetch(`/api-backend/retornos?${queryParams.toString()}`, {
        headers: {
          "Authorization": `Bearer ${token || ""}`
        }
      });
      const result = await response.json();

      if (result.success && result.data?.items) {
        setItems(result.data.items);
        setTotalPages(result.data.meta?.totalPages || 1);
        setTotalItems(result.data.meta?.total || 0);
      } else {
        setMockData();
      }
    } catch (err) {
      console.error("Erro ao buscar retornos:", err);
      setMockData();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchRetornos(1);
  }, [statusFilter, typeFilter, periodFilter, unidadeFilter]);

  // Carrega a lista de filiais uma única vez ao montar
  useEffect(() => {
    const token = localStorage.getItem("vettutor_token");
    fetch("/api-backend/retornos/unidades", {
      headers: { "Authorization": `Bearer ${token || ""}` }
    })
      .then(r => r.json())
      .then(result => {
        if (result.success && Array.isArray(result.data)) {
          setUnidades(result.data);
        }
      })
      .catch(() => {}); // silencioso — se falhar só não exibe o dropdown
  }, []);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      fetchRetornos(newPage);
    }
  };

  const setMockData = () => {
    // Caso de fallback do sandbox para demonstração
    const mock: RetornoItem[] = [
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
        notes: "REFORÇO ANUAL CONTRA RAIVA - Data máxima da vacina: 07/03/2026",
        nomUnidOper: null,
        codUnidOper: null,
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
        notes: "REFORÇO ANUAL CONTRA V10 - Data máxima da vacina: 07/03/2026",
        nomUnidOper: null,
        codUnidOper: null,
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
        notes: "REFORÇO ANUAL CONTRA RAIVA - Data máxima da vacina: 31/03/2026",
        nomUnidOper: null,
        codUnidOper: null,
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
        notes: "Retorno de consulta clínica geral",
        nomUnidOper: null,
        codUnidOper: null,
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
        notes: "Retorno de consulta - avaliação dermatológica",
        nomUnidOper: null,
        codUnidOper: null,
      }
    ];
    
    // Filtro simples em memória para o mock
    let filtered = mock;
    if (statusFilter !== "ALL" && statusFilter) {
      filtered = filtered.filter(item => item.status === statusFilter);
    }
    if (typeFilter) {
      filtered = filtered.filter(item => item.type === typeFilter);
    }
    if (search) {
      filtered = filtered.filter(item => 
        item.ownerName.toLowerCase().includes(search.toLowerCase()) ||
        item.animalName.toLowerCase().includes(search.toLowerCase())
      );
    }
    setItems(filtered);
  };

  // Selecionar/Deselecionar todos
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(items.map(item => item.id));
    } else {
      setSelectedIds([]);
    }
  };

  // Selecionar um item
  const handleSelectItem = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
    }
  };

  // Disparo em lote
  const handleDispararLote = async () => {
    if (selectedIds.length === 0) return;
    
    setSending(true);
    setAlert(null);
    
    const token = localStorage.getItem("vettutor_token");
    try {
      const response = await fetch("/api-backend/retornos/disparar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify({ ids: selectedIds })
      });
      
      const result = await response.json();
      
      if (result.success && result.data) {
        const { successCount, failedCount } = result.data;
        setAlert({
          type: "success",
          message: `Sucesso! ${successCount} mensagens disparadas pelo WhatsApp. Falhas: ${failedCount}.`
        });
        setSelectedIds([]);
        fetchRetornos(); // Recarrega lista
      } else {
        setAlert({
          type: "error",
          message: result.error?.message || "Ocorreu um erro ao disparar as notificações."
        });
      }
    } catch (err) {
      console.error(err);
      setAlert({
        type: "error",
        message: "Erro de conexão com o servidor de disparos."
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar Lateral Premium */}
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
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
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
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 text-sm font-semibold border border-emerald-500/20"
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
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-8 overflow-y-auto z-10 max-w-7xl mx-auto w-full">
        {/* Header Row */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Disparador de Campanhas</h1>
            <p className="text-sm text-slate-400">Selecione os pets e realize notificações preventivas em lote via WhatsApp.</p>
          </div>
        </header>

        {/* Feedback Alert */}
        {alert && (
          <div className={`p-4 rounded-xl mb-6 border ${
            alert.type === "success" 
              ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400" 
              : "bg-red-500/5 border-red-500/20 text-red-400"
          }`}>
            <span className="font-semibold block">{alert.type === "success" ? "✅ Ação Concluída" : "❌ Falha no Envio"}</span>
            <span className="text-xs">{alert.message}</span>
          </div>
        )}

        {/* Painel Operacional de Controle */}
        <section className="p-6 rounded-2xl border border-slate-800 bg-slate-900/30 backdrop-blur mb-8 flex flex-col md:flex-row md:items-center gap-4 justify-between">
          <div className="flex flex-wrap items-center gap-4">
            {/* Campo de Busca */}
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar Tutor ou Pet..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchRetornos()}
                className="pl-4 pr-10 py-2 w-64 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-sm focus:border-emerald-500/30 focus:outline-none transition-all"
              />
              <button 
                onClick={() => fetchRetornos()}
                className="absolute right-3 top-2.5 text-slate-500 hover:text-white"
              >
                🔍
              </button>
            </div>

            {/* Filtro de Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-2 px-4 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-sm focus:border-emerald-500/30 focus:outline-none transition-all"
            >
              <option value="ALL">Todos os Status</option>
              <option value="PENDING">PENDING (Apenas Pendentes)</option>
              <option value="SENT">SENT (Enviados)</option>
              <option value="ACKNOWLEDGED">ACKNOWLEDGED (Agendados)</option>
            </select>

            {/* Filtro de Procedimento */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="py-2 px-4 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-sm focus:border-emerald-500/30 focus:outline-none transition-all"
            >
              <option value="">Todos os Procedimentos</option>
              <option value="Vacina">Vacina</option>
              <option value="Consulta">Consulta</option>
            </select>

            {/* Filtro de Período Temporal */}
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="py-2 px-4 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-sm focus:border-emerald-500/30 focus:outline-none transition-all"
            >
              <option value="ALL">Todos os Períodos</option>
              <option value="MONTH">Vencendo este Mês (padrão)</option>
              <option value="WEEK">Vencendo esta Semana</option>
              <option value="OVERDUE">Atrasados / Vencidos</option>
            </select>

            {/* Filtro de Filial / Unidade Operacional (exibe apenas se houver mais de 1 filial) */}
            {unidades.length > 1 && (
              <select
                value={unidadeFilter}
                onChange={(e) => setUnidadeFilter(e.target.value)}
                className="py-2 px-4 rounded-lg border border-slate-800 bg-slate-950 text-slate-200 text-sm focus:border-emerald-500/30 focus:outline-none transition-all"
              >
                <option value="">🏥 Todas as Filiais</option>
                {unidades.map((u) => (
                  <option key={u.cod} value={String(u.cod)}>
                    {u.nome}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Botão de Disparo em Lote */}
          <button
            onClick={handleDispararLote}
            disabled={selectedIds.length === 0 || sending}
            className={`px-6 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all ${
              selectedIds.length > 0 && !sending
                ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/10"
                : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
            }`}
          >
            {sending 
              ? "Enviando Notificações..." 
              : `Disparar WhatsApp (${selectedIds.length}) 💬`}
          </button>
        </section>

        {/* Tabela de Campanhas */}
        <section className="p-6 rounded-2xl border border-slate-800 bg-slate-900/10 backdrop-blur">
          {loading ? (
            <div className="py-20 flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-lg border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
              <span className="text-xs text-slate-500">Filtrando e carregando lista do Vertis...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-20 text-center text-slate-500 text-sm">
              Nenhum retorno preventivo correspondente aos filtros aplicados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-4 px-4 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={items.length > 0 && selectedIds.length === items.length}
                        onChange={handleSelectAll}
                        className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                    </th>
                    <th className="py-4 px-4">Paciente (Pet / Tutor)</th>
                    <th className="py-4 px-4">Procedimento / Notas</th>
                    <th className="py-4 px-4">Telefone</th>
                    {unidades.length > 1 && <th className="py-4 px-4">Filial</th>}
                    <th className="py-4 px-4">Vencimento</th>
                    <th className="py-4 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {items.map((item) => (
                    <tr 
                      key={item.id} 
                      className={`hover:bg-white/[0.01] transition-all ${
                        selectedIds.includes(item.id) ? "bg-emerald-500/[0.02]" : ""
                      }`}
                    >
                      <td className="py-4 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item.id)}
                          onChange={(e) => handleSelectItem(item.id, e.target.checked)}
                          className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="py-4 px-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-xs">
                          {item.type === "Vacina" ? "🐕" : "🐈"}
                        </div>
                        <div>
                          <h5 className="font-semibold text-white">{item.animalName}</h5>
                          <p className="text-[10px] text-slate-300/70 font-medium">Tutor: {item.ownerName}</p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-medium text-slate-200 block">{item.type}</span>
                        <span className="text-[10px] text-slate-400 block max-w-sm truncate">{item.notes}</span>
                      </td>
                      <td className="py-4 px-4 text-xs font-semibold text-slate-400">
                        {item.phone1.replace("55", "")}
                      </td>
                      {unidades.length > 1 && (
                        <td className="py-4 px-4">
                          <span className="px-2 py-0.5 text-[10px] rounded-md bg-slate-800/80 border border-slate-700 text-slate-400 font-medium">
                            {item.nomUnidOper || "—"}
                          </span>
                        </td>
                      )}
                      <td className="py-4 px-4 text-xs font-medium text-slate-300">
                        {new Date(item.dueAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                          (STATUS_MAP[item.status] ?? STATUS_MAP["PENDING"]).classes
                        }`}>
                          {(STATUS_MAP[item.status] ?? { label: item.status }).label}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 🚀 Painel de Paginação Premium */}
          {!loading && items.length > 0 && (
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-800">
              <div className="text-xs text-slate-400">
                Mostrando <span className="font-semibold text-white">{Math.min((page - 1) * 50 + 1, totalItems)}</span> a{" "}
                <span className="font-semibold text-white">{Math.min(page * 50, totalItems)}</span> de{" "}
                <span className="font-semibold text-emerald-400">{totalItems.toLocaleString("pt-BR")}</span> registros.
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 1}
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                    page === 1
                      ? "border-slate-800 text-slate-600 bg-slate-950/20 cursor-not-allowed"
                      : "border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white bg-slate-900/50 hover:bg-slate-900"
                  }`}
                >
                  ◀ Anterior
                </button>

                <div className="px-4 py-1.5 rounded-lg bg-slate-950/50 border border-slate-800/80 text-[11px] text-slate-300 font-medium">
                  Página <span className="font-bold text-white">{page}</span> de <span className="font-bold text-slate-400">{totalPages}</span>
                </div>

                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page === totalPages}
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-all ${
                    page === totalPages
                      ? "border-slate-800 text-slate-600 bg-slate-950/20 cursor-not-allowed"
                      : "border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white bg-slate-900/50 hover:bg-slate-900"
                  }`}
                >
                  Próxima ▶
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* 🚀 Barra de Ação Flutuante Premium (Floating Action Bar) */}
      {selectedIds.length > 0 && (
        <div 
          className="fixed bottom-6 left-1/2 -translate-x-1/2 max-w-lg w-full px-4 z-50"
          style={{
            animation: 'slideUpCampanha 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards'
          }}
        >
          <div className="p-4 rounded-2xl border border-emerald-500/20 bg-slate-900/90 backdrop-blur-xl shadow-2xl shadow-slate-950/50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-slate-300">
                {selectedIds.length} {selectedIds.length === 1 ? "selecionado" : "selecionados"}
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedIds([])}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-all"
              >
                Limpar
              </button>
              
              <button
                onClick={handleDispararLote}
                disabled={sending}
                className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                {sending ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-950/20 border-t-slate-950 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    Disparar Lembretes 🚀
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Injeta animação localmente de forma limpa e isolada */}
          <style>{`
            @keyframes slideUpCampanha {
              from {
                transform: translate(-50%, 30px);
                opacity: 0;
              }
              to {
                transform: translate(-50%, 0);
                opacity: 1;
              }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
