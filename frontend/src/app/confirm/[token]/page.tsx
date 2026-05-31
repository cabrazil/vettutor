"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";

interface PublicRetorno {
  id: string;
  ownerName: string;
  animalName: string;
  type: string;
  dueAt: string;
  notes: string | null;
  status: string;
}

export default function ConfirmPage() {
  const [mounted, setMounted] = useState(false);
  const params = useParams();

  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [retorno, setRetorno] = useState<PublicRetorno | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Efeito 1: Garante a montagem completa e limpa no cliente (ignora SSR e Hydration Mismatch de forma perfeita)
  useEffect(() => {
    setMounted(true);
  }, []);

  // Efeito 2: Lê o token de forma extremamente estável no lado do cliente
  useEffect(() => {
    if (!mounted) return;

    let detectedToken = params?.token as string;
    
    if (!detectedToken && typeof window !== "undefined") {
      const cleanPath = window.location.pathname.split('?')[0].replace(/\/$/, "");
      const parts = cleanPath.split("/");
      const lastPart = parts[parts.length - 1];
      if (lastPart && lastPart !== "confirm" && lastPart.length > 5) {
        detectedToken = lastPart;
      }
    }

    if (detectedToken) {
      setToken(detectedToken);
    } else {
      setError("Token de segurança do lembrete não identificado.");
      setLoading(false);
    }
  }, [mounted, params]);

  // Efeito 3: Busca dados do pet usando o token estabilizado
  useEffect(() => {
    if (!token) return;

    const fetchRetorno = async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        const response = await fetch(`/api-backend/retornos/public/${token}?t=${Date.now()}`, {
          headers: {
            "ngrok-skip-browser-warning": "true"
          },
          signal: controller.signal
        });
        
        const result = await response.json();

        if (result.success && result.data) {
          setRetorno(result.data);
          if (result.data.status === "ACKNOWLEDGED") {
            setConfirmed(true);
          }
        } else {
          setError(result.error?.message || "Lembrete de agendamento não localizado no banco de dados.");
        }
      } catch (err) {
        console.error("Erro no fetch do retorno:", err);
        setError("Erro de conexão ao carregar informações da clínica. Por favor, atualize a página.");
      } finally {
        clearTimeout(timeoutId);
        setLoading(false);
      }
    };

    fetchRetorno();
  }, [token]);

  // Ação de confirmar retorno pelo tutor
  const handleConfirm = async () => {
    if (!token || submitting) return;

    setSubmitting(true);
    setError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(`/api-backend/retornos/public/${token}/confirmar?t=${Date.now()}`, {
        method: "POST",
        headers: {
          "ngrok-skip-browser-warning": "true"
        },
        signal: controller.signal
      });
      const result = await response.json();

      if (result.success) {
        setConfirmed(true);
      } else {
        setError(result.error?.message || "Ocorreu um erro ao confirmar o agendamento.");
      }
    } catch (err) {
      console.error(err);
      setError("Erro de conexão ao processar a confirmação. Tente novamente.");
    } finally {
      clearTimeout(timeoutId);
      setSubmitting(false);
    }
  };

  // Se o componente ainda não montou no cliente, exibe a tela de carregamento estático inicial
  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Iniciando canal de atendimento...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Carregando informações do pet...</p>
          <span className="text-[10px] text-slate-600 block">
            ID Segurança: {token ? `${token.substring(0, 8)}...` : "Buscando token ativo..."}
          </span>
        </div>
      </div>
    );
  }

  if (error && !confirmed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 text-center">
        <div className="max-w-md w-full p-8 rounded-2xl border border-red-500/20 bg-red-500/5 backdrop-blur">
          <span className="text-4xl block mb-4">⚠️</span>
          <h2 className="text-xl font-bold text-white mb-2">Ops! Ocorreu um problema</h2>
          <p className="text-sm text-slate-400 mb-6">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-all uppercase tracking-wider mb-4"
          >
            Tentar Novamente 🔄
          </button>
          <p className="text-xs text-slate-500 mt-4">Se o erro persistir, entre em contato direto com a clínica veterinária para agendamento.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 sm:p-6 text-slate-200">
      <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/60 backdrop-blur shadow-2xl overflow-hidden">
        {/* Banner Superior com Logo / Ilustração Acolhedora */}
        <div className="relative py-12 px-6 bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-xl mb-4 text-3xl">
            🐾
          </div>
          <h1 className="text-2xl font-black tracking-tight">VetTutor Saúde</h1>
          <p className="text-xs font-semibold uppercase tracking-wider opacity-85 mt-1">Cuidado preventivo para quem você ama</p>
        </div>

        {/* Corpo Principal da Página */}
        <div className="p-6 sm:p-8 flex flex-col">
          {confirmed ? (
            /* Estado Confirmado */
            <div className="text-center py-6 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-3xl mx-auto mb-4 animate-bounce">
                🎉
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Retorno Confirmado!</h2>
              <p className="text-sm text-slate-300 mb-6">
                Tudo pronto, <strong>{retorno?.ownerName}</strong>! A presença de <strong>{retorno?.animalName}</strong> foi confirmada e nossa equipe operacional já separou a agenda.
              </p>
              
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/40 text-left text-xs text-slate-400 mb-6 flex flex-col gap-2">
                <span className="block">📅 <strong>Procedimento:</strong> {retorno?.type}</span>
                {retorno?.notes && <span className="block">📝 <strong>Recomendações:</strong> {retorno?.notes}</span>}
              </div>

              <p className="text-xs text-emerald-400 font-semibold">
                Enviamos uma confirmação em seu WhatsApp! Até breve! 👋
              </p>
            </div>
          ) : (
            /* Estado de Ação / Confirmação pendente */
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <h2 className="text-lg font-bold text-white mb-2">Olá, {retorno?.ownerName}!</h2>
                <p className="text-sm text-slate-400">
                  Está na hora do reforço preventivo de saúde do(a) seu(sua) amado(a) <strong>{retorno?.animalName}</strong>.
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-800 bg-slate-950/50 flex flex-col gap-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500">Agendamento de Retorno:</span>
                  <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                    PENDENTE
                  </span>
                </div>
                
                <div className="flex flex-col gap-2 text-sm text-slate-200 pt-2 border-t border-slate-900">
                  <span className="block">🩺 <strong>Procedimento:</strong> {retorno?.type}</span>
                  {retorno?.notes && (
                    <span className="block text-xs text-slate-400 bg-slate-950 p-2.5 rounded-lg border border-slate-900 mt-1">
                      {retorno?.notes}
                    </span>
                  )}
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg border border-red-500/20 bg-red-500/5 text-xs text-red-400 text-center animate-shake">
                  {error}
                </div>
              )}

              {/* Botões de Decisão */}
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleConfirm}
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm tracking-wide uppercase transition-all shadow-xl shadow-emerald-500/10"
                >
                  {submitting ? "Processando Confirmação..." : "Confirmar Presença ✅"}
                </button>

                <a
                  href={`https://wa.me/5511987654321?text=Olá, gostaria de reagendar o retorno do ${retorno?.animalName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 rounded-2xl border border-slate-800 hover:bg-white/5 text-slate-300 font-bold text-sm tracking-wide uppercase text-center transition-all"
                >
                  Solicitar Reagendamento 📅
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
