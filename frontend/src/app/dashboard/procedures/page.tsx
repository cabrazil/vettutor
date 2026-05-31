"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Pet {
  id: string;
  name: string;
  species: "DOG" | "CAT";
  breed: string;
  tutor?: {
    name: string;
  };
}

interface ProcedureType {
  id: string;
  name: string;
  category: "VACCINE" | "DEWORMING" | "FLEA_TICK" | "BATH" | "CHECKUP" | "OTHER";
  defaultIntervalDays: number;
}

interface Procedure {
  id: string;
  pet: Pet;
  procedureType: ProcedureType;
  performedAt: string;
  nextDueDate: string;
  notes?: string;
}

export default function ProceduresPage() {
  const [loading, setLoading] = useState(true);
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [procedureTypes, setProcedureTypes] = useState<ProcedureType[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Estado do Formulário
  const [formData, setFormData] = useState({
    petId: "",
    procedureTypeId: "",
    performedAt: "",
    notes: "",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("vettutor_token");
      
      // 1. Busca procedimentos realizados
      const procRes = await fetch("/api-backend/procedures", {
        headers: { "Authorization": `Bearer ${token || ""}` },
      });
      const procResult = await procRes.json();
      if (procResult.success) setProcedures(procResult.data);

      // 2. Busca Tipos de Procedimento
      const typeRes = await fetch("/api-backend/procedures/types", {
        headers: { "Authorization": `Bearer ${token || ""}` },
      });
      const typeResult = await typeRes.json();
      if (typeResult.success) setProcedureTypes(typeResult.data);

      // 3. Busca Tutores e extrai lista plana de pets para seletores
      const tutorRes = await fetch("/api-backend/tutors", {
        headers: { "Authorization": `Bearer ${token || ""}` },
      });
      const tutorResult = await tutorRes.json();
      if (tutorResult.success) {
        const flatPets: Pet[] = [];
        tutorResult.data.forEach((t: any) => {
          t.pets.forEach((p: any) => {
            flatPets.push({
              id: p.id,
              name: p.name,
              species: p.species,
              breed: p.breed,
              tutor: { name: t.name },
            });
          });
        });
        setPets(flatPets);
      }
    } catch (err) {
      console.error("Erro ao carregar dados de procedimentos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenModal = () => {
    setFormData({
      petId: pets[0]?.id || "",
      procedureTypeId: procedureTypes[0]?.id || "",
      performedAt: new Date().toISOString().substring(0, 10),
      notes: "",
    });
    setMessage({ type: "", text: "" });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage({ type: "", text: "" });

    const payload = {
      petId: formData.petId,
      procedureTypeId: formData.procedureTypeId,
      performedAt: new Date(formData.performedAt).toISOString(),
      notes: formData.notes || undefined,
    };

    try {
      const token = localStorage.getItem("vettutor_token");
      const response = await fetch("/api-backend/procedures", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        setMessage({ type: "success", text: "Procedimento registrado com sucesso! Lembrete preventivo agendado. 🔔" });
        fetchData();
        setTimeout(() => {
          setIsModalOpen(false);
        }, 1500);
      } else {
        setMessage({ type: "error", text: result.error?.message || "Erro ao registrar procedimento." });
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Erro ao conectar com o servidor." });
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("pt-BR");
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case "VACCINE":
        return <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">VACINA</span>;
      case "DEWORMING":
        return <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-amber-500/10 border border-amber-500/20 text-amber-400">VERMÍFUGO</span>;
      case "FLEA_TICK":
        return <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">FLEA & TICK</span>;
      case "CHECKUP":
        return <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-purple-500/10 border border-purple-500/20 text-purple-400">CHECKUP</span>;
      default:
        return <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-slate-800 border border-border-light text-slate-400">OUTRO</span>;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar Lateral */}
      <aside className="w-64 border-r border-border-light bg-slate-950/80 backdrop-blur-md flex flex-col justify-between p-6 z-20">
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <span className="text-sm">🐾</span>
            </div>
            <span className="text-lg font-bold font-display tracking-tight text-white">
              Vet<span className="text-emerald-400">Tutor</span>
            </span>
          </div>

          <nav className="flex flex-col gap-2">
            <Link 
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
            >
              <span>📊</span> Dashboard
            </Link>
            <Link 
              href="/dashboard/import"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
            >
              <span>📥</span> Importar CSV
            </Link>
            <Link 
              href="/dashboard/pets"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
            >
              <span>🐾</span> Pets & Tutores
            </Link>
            <Link 
              href="/dashboard/procedures"
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 text-sm font-semibold border border-emerald-500/20"
            >
              <span>🩺</span> Procedimentos
            </Link>
          </nav>
        </div>

        <div className="text-center text-[10px] text-slate-600">
          VetTutor Health Tracker v1.0.0
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 p-8 overflow-y-auto max-w-7xl mx-auto z-10 w-full">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold font-display text-white tracking-tight">Procedimentos Clínicos</h1>
            <p className="text-sm text-slate-500">Histórico de vacinação, tratamentos preventivos e gerenciamento de retornos.</p>
          </div>
          
          <button 
            onClick={handleOpenModal}
            className="px-5 py-2.5 text-sm font-bold rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:scale-[1.02]"
          >
            Registrar Novo Procedimento +
          </button>
        </header>

        {loading ? (
          <div className="h-64 flex items-center justify-center">
            <div className="w-10 h-10 rounded-xl border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
          </div>
        ) : (
          <section className="glass-panel p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-border-light text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-4 px-4">Paciente (Pet)</th>
                    <th className="py-4 px-4">Procedimento Aplicado</th>
                    <th className="py-4 px-4">Categoria</th>
                    <th className="py-4 px-4">Data Realizada</th>
                    <th className="py-4 px-4">Data do Próximo Reforço</th>
                    <th className="py-4 px-4">Notas Clínicas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light/40">
                  {procedures.map((proc) => (
                    <tr key={proc.id} className="hover:bg-white/[0.01] transition-all">
                      {/* Paciente Pet */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span>{proc.pet.species === "DOG" ? "🐕" : "🐈"}</span>
                          <div>
                            <span className="font-bold text-white">{proc.pet.name}</span>
                            <span className="text-[9px] text-slate-500 block">Tutor: {proc.pet.tutor?.name}</span>
                          </div>
                        </div>
                      </td>

                      {/* Procedimento */}
                      <td className="py-4 px-4 font-semibold text-slate-200">
                        {proc.procedureType.name}
                      </td>

                      {/* Categoria */}
                      <td className="py-4 px-4">
                        {getCategoryBadge(proc.procedureType.category)}
                      </td>

                      {/* Data Aplicado */}
                      <td className="py-4 px-4 text-xs text-slate-400">
                        {formatDate(proc.performedAt)}
                      </td>

                      {/* Próxima Dose */}
                      <td className="py-4 px-4 text-xs font-bold text-emerald-400">
                        📅 {formatDate(proc.nextDueDate)}
                      </td>

                      {/* Notas */}
                      <td className="py-4 px-4 text-xs text-slate-500 italic max-w-xs truncate">
                        {proc.notes || "Sem observações"}
                      </td>
                    </tr>
                  ))}
                  {procedures.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-500 italic">
                        Nenhum procedimento clínico cadastrado nesta clínica.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* 🌟 Modal de Lançamento de Procedimento */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-[fadeIn_0.2s_ease]">
          <div className="glass-panel w-full max-w-lg p-8 border-emerald-500/20 shadow-2xl flex flex-col gap-6">
            <header className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold font-display text-white">Registrar Procedimento Aplicado</h3>
                <p className="text-xs text-slate-400">Lance vacinas, vermífugos ou banhos. O lembrete futuro será gerado instantaneamente.</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-500 hover:text-white transition-all text-lg"
              >
                ✕
              </button>
            </header>

            {message.text && (
              <div className={`p-4 rounded-lg text-xs font-semibold border ${
                message.type === "success" 
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                  : "bg-red-500/10 border-red-500/20 text-red-400"
              }`}>
                {message.text}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* Pet Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Paciente (Pet)</label>
                <select
                  required
                  value={formData.petId}
                  onChange={(e) => setFormData({ ...formData, petId: e.target.value })}
                  className="glass-input px-3 py-2 text-xs"
                >
                  {pets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.species === "DOG" ? "🐕" : "🐈"} {pet.name} (Tutor: {pet.tutor?.name}) — {pet.breed}
                    </option>
                  ))}
                  {pets.length === 0 && (
                    <option value="" disabled>Cadastre um pet primeiro!</option>
                  )}
                </select>
              </div>

              {/* Procedure Type Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Procedimento / Vacina</label>
                <select
                  required
                  value={formData.procedureTypeId}
                  onChange={(e) => setFormData({ ...formData, procedureTypeId: e.target.value })}
                  className="glass-input px-3 py-2 text-xs"
                >
                  {procedureTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name} (Intervalo: {type.defaultIntervalDays} dias)
                    </option>
                  ))}
                </select>
              </div>

              {/* Data de Execução */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Data de Realização</label>
                <input
                  type="date"
                  required
                  value={formData.performedAt}
                  onChange={(e) => setFormData({ ...formData, performedAt: e.target.value })}
                  className="glass-input px-3 py-2 text-xs text-slate-400"
                />
              </div>

              {/* Notas Clínicas */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Observações Clínicas (Notas)</label>
                <textarea
                  placeholder="ex: Lote X102, aplicado na coxa traseira. Pet comportou-se bem."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="glass-input px-3 py-2 text-xs h-20 resize-none"
                />
              </div>

              <div className="flex gap-4 mt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 text-xs font-bold rounded-lg border border-border-light hover:bg-white/5 text-white transition-all"
                >
                  Cancelar
                </button>
                
                <button
                  type="submit"
                  disabled={actionLoading || pets.length === 0}
                  className="flex-1 py-3 text-xs font-bold rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-white transition-all flex items-center justify-center hover:scale-[1.01]"
                >
                  {actionLoading ? "Lançando vacina..." : "Confirmar e Agendar Reforço"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
