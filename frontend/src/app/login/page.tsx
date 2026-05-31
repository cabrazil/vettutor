"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Estados de Formulário
  const [loginData, setLoginData] = useState({
    clinicSlug: "",
    email: "",
    password: "",
  });

  const [signupData, setSignupData] = useState({
    clinicName: "",
    clinicSlug: "",
    ownerName: "",
    ownerEmail: "",
    ownerPassword: "",
  });

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      // Simulação do fetch para o endpoint do backend /api/auth/login
      const response = await fetch("/api-backend/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginData),
      });

      const result = await response.json();

      if (result.success) {
        setMessage({ type: "success", text: "Login realizado com sucesso! Redirecionando..." });
        // Grava o token e dados no localStorage do cliente
        localStorage.setItem("vettutor_token", result.data.token);
        localStorage.setItem("vettutor_clinic", JSON.stringify(result.data.clinic));
        localStorage.setItem("vettutor_user", JSON.stringify(result.data.user));

        // Redireciona para o dashboard principal
        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 1500);
      } else {
        setMessage({ type: "error", text: result.error?.message || "Credenciais inválidas." });
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Erro ao conectar com o servidor. O backend está ativo?" });
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await fetch("/api-backend/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupData),
      });

      const result = await response.json();

      if (result.success) {
        setMessage({ type: "success", text: "Clínica registrada com sucesso! Faça login para acessar." });
        setTimeout(() => {
          setIsLogin(true);
          setMessage({ type: "", text: "" });
        }, 2000);
      } else {
        setMessage({ type: "error", text: result.error?.message || "Erro ao registrar clínica." });
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Erro de conexão ao registrar clínica." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Lado Esquerdo - Branding & Visual (50%) */}
      <div className="relative hidden md:flex md:w-1/2 bg-slate-950 items-center justify-center p-12 overflow-hidden border-r border-border-glass">
        {/* Anéis e Orbes de Luz de Fundo */}
        <div className="absolute w-[400px] h-[400px] rounded-full bg-emerald-500/10 filter blur-3xl top-1/4 left-1/4 animate-pulse" />
        <div className="absolute w-[300px] h-[300px] rounded-full bg-amber-500/5 filter blur-3xl bottom-1/4 right-1/4" />

        <div className="relative z-10 w-full max-w-md text-left flex flex-col justify-between h-[80%]">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <span className="text-xl">🐾</span>
            </div>
            <span className="text-2xl font-bold font-display tracking-tight text-white">
              Vet<span className="text-emerald-400">Tutor</span>
            </span>
          </div>

          {/* Citação Inspiracional */}
          <div className="my-auto flex flex-col gap-6">
            <div className="glass-panel p-8 border-emerald-500/10">
              <span className="text-emerald-400 text-5xl font-serif">“</span>
              <p className="text-lg text-slate-300 font-normal leading-relaxed -mt-4 italic">
                O VetTutor mudou a nossa rotina clínica. Conseguimos resgatar mais de 120 pets cujos reforços de vacinas estavam atrasados, e nossos clientes adoraram a praticidade da confirmação rápida de retornos via WhatsApp.
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs">🩺</div>
                <div>
                  <h4 className="text-xs font-bold text-white">Dr. Roberto Santos</h4>
                  <p className="text-[10px] text-slate-500">Diretor Clínico - vettutor-sp</p>
                </div>
              </div>
            </div>

            {/* Métrica Dinâmica */}
            <div className="flex gap-4">
              <div className="glass-panel px-6 py-4 flex-1 text-center border-emerald-500/5">
                <span className="text-2xl font-bold text-emerald-400">84.5%</span>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">Taxa de Conversão</p>
              </div>
              <div className="glass-panel px-6 py-4 flex-1 text-center border-emerald-500/5">
                <span className="text-2xl font-bold text-amber-400">One-Tap</span>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">Confirmação Rápida</p>
              </div>
            </div>
          </div>

          {/* Footer Lado Esquerdo */}
          <div className="text-[10px] text-slate-600">
            Tecnologia de Relacionamento Veterinário Multi-Tenant Premium.
          </div>
        </div>
      </div>

      {/* Lado Direito - Formulários de Ação (50%) */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 sm:p-16 z-10">
        <div className="w-full max-w-md flex flex-col gap-8">
          {/* Header Mobile / Info */}
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl font-extrabold font-display tracking-tight text-white sm:text-4xl">
              {isLogin ? "Acesse sua Clínica" : "Cadastre sua Clínica"}
            </h2>
            <p className="text-sm text-slate-400">
              {isLogin 
                ? "Entre com suas credenciais para gerenciar lembretes e relatórios." 
                : "Crie sua conta corporativa e comece a reter clientes em instantes."}
            </p>
          </div>

          {/* Exibição de Alertas */}
          {message.text && (
            <div className={`p-4 rounded-lg text-sm font-semibold border ${
              message.type === "success" 
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                : "bg-red-500/10 border-red-500/20 text-red-400"
            }`}>
              {message.text}
            </div>
          )}

          {/* Formulário de Login */}
          {isLogin ? (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">ID/Slug da Clínica</label>
                <input
                  type="text"
                  required
                  placeholder="ex: vettutor-sp"
                  value={loginData.clinicSlug}
                  onChange={(e) => setLoginData({ ...loginData, clinicSlug: e.target.value })}
                  className="glass-input px-4 py-3 text-sm focus:border-emerald-500/50 focus:shadow-emerald-500/10"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">E-mail do Usuário</label>
                <input
                  type="email"
                  required
                  placeholder="seuemail@exemplo.com"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  className="glass-input px-4 py-3 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">Senha de Acesso</label>
                  <a href="#" className="text-[11px] text-emerald-400 hover:underline">Esqueceu a senha?</a>
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="glass-input px-4 py-3 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="animate-glow mt-2 w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-white font-bold transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
              >
                {loading ? "Autenticando..." : "Entrar no Painel ➜"}
              </button>
            </form>
          ) : (
            /* Formulário de Cadastro (Signup) */
            <form onSubmit={handleSignupSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Nome da Clínica</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Clínica Vet Vida"
                  value={signupData.clinicName}
                  onChange={(e) => setSignupData({ ...signupData, clinicName: e.target.value })}
                  className="glass-input px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Slug Exclusivo da Clínica (URL)</label>
                <input
                  type="text"
                  required
                  placeholder="ex: vetvida-sp"
                  value={signupData.clinicSlug}
                  onChange={(e) => setSignupData({ ...signupData, clinicSlug: e.target.value })}
                  className="glass-input px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Nome do Proprietário</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Dr. Carlos Eduardo"
                  value={signupData.ownerName}
                  onChange={(e) => setSignupData({ ...signupData, ownerName: e.target.value })}
                  className="glass-input px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">E-mail do Proprietário</label>
                <input
                  type="email"
                  required
                  placeholder="carlos@exemplo.com"
                  value={signupData.ownerEmail}
                  onChange={(e) => setSignupData({ ...signupData, ownerEmail: e.target.value })}
                  className="glass-input px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Senha do Proprietário</label>
                <input
                  type="password"
                  required
                  placeholder="Mínimo 6 caracteres"
                  value={signupData.ownerPassword}
                  onChange={(e) => setSignupData({ ...signupData, ownerPassword: e.target.value })}
                  className="glass-input px-4 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="animate-glow mt-2 w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-white font-bold transition-all flex items-center justify-center hover:scale-[1.01]"
              >
                {loading ? "Criando clínica..." : "Cadastrar Clínica & Criar OWNER"}
              </button>
            </form>
          )}

          {/* Seletor entre Login/Signup */}
          <div className="text-center text-sm text-slate-500 mt-2">
            {isLogin ? (
              <>
                Não tem uma conta corporativa?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(false);
                    setMessage({ type: "", text: "" });
                  }}
                  className="text-emerald-400 hover:underline font-semibold"
                >
                  Criar clínica grátis
                </button>
              </>
            ) : (
              <>
                Já possui uma clínica registrada?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(true);
                    setMessage({ type: "", text: "" });
                  }}
                  className="text-emerald-400 hover:underline font-semibold"
                >
                  Entrar na clínica
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
