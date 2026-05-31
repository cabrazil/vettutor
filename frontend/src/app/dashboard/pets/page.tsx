"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Pet {
  id: string;
  name: string;
  species: "DOG" | "CAT";
  breed: string;
  birthDate: string;
  weight: number;
  sex: "MALE" | "FEMALE";
}

interface Tutor {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  address: string;
  pets: Pet[];
}

export default function PetsPage() {
  const [loading, setLoading] = useState(true);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Estado do Formulário Tutor + Pet
  const [formData, setFormData] = useState({
    tutorName: "",
    tutorEmail: "",
    tutorPhone: "",
    tutorCpf: "",
    tutorAddress: "",
    petName: "",
    petSpecies: "DOG" as "DOG" | "CAT",
    petBreed: "",
    petBirthDate: "",
    petWeight: "",
    petSex: "MALE" as "MALE" | "FEMALE",
  });

  const fetchTutors = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("vettutor_token");
      const response = await fetch("/api-backend/tutors", {
        headers: {
          "Authorization": `Bearer ${token || ""}`,
        },
      });
      const result = await response.json();
      if (result.success) {
        setTutors(result.data);
      }
    } catch (err) {
      console.error("Erro ao buscar tutores:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTutors();
  }, []);

  const handleOpenModal = () => {
    setFormData({
      tutorName: "",
      tutorEmail: "",
      tutorPhone: "",
      tutorCpf: "",
      tutorAddress: "",
      petName: "",
      petSpecies: "DOG",
      petBreed: "",
      petBirthDate: "",
      petWeight: "",
      petSex: "MALE",
    });
    setMessage({ type: "", text: "" });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMessage({ type: "", text: "" });

    const payload = {
      name: formData.tutorName,
      email: formData.tutorEmail,
      phone: formData.tutorPhone,
      cpf: formData.tutorCpf,
      address: formData.tutorAddress,
      pet: {
        name: formData.petName,
        species: formData.petSpecies,
        breed: formData.petBreed,
        birthDate: formData.petBirthDate ? new Date(formData.petBirthDate).toISOString() : undefined,
        weight: formData.petWeight ? parseFloat(formData.petWeight) : undefined,
        sex: formData.petSex,
      },
    };

    try {
      const token = localStorage.getItem("vettutor_token");
      const response = await fetch("/api-backend/tutors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        setMessage({ type: "success", text: "Tutor & Pet cadastrados com sucesso! ✨" });
        fetchTutors();
        setTimeout(() => {
          setIsModalOpen(false);
        }, 1500);
      } else {
        setMessage({ type: "error", text: result.error?.message || "Erro ao cadastrar tutor." });
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: "error", text: "Erro ao conectar com o servidor." });
    } finally {
      setActionLoading(false);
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
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 text-sm font-semibold border border-emerald-500/20"
            >
              <span>🐾</span> Pets & Tutores
            </Link>
            <Link 
              href="/dashboard/procedures"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white text-sm font-medium transition-all"
            >
              <span>🩺</span> Procedimentos
            </Link>
          </nav>
        </div>

        <div className="text-center text-[10px] text-slate-600">
          VetTutor Patients DB v1.0.0
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 p-8 overflow-y-auto max-w-7xl mx-auto z-10 w-full">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold font-display text-white tracking-tight">Pets & Tutores</h1>
            <p className="text-sm text-slate-500">Gerenciamento completo de prontuários e contatos de clientes.</p>
          </div>
          
          <button 
            onClick={handleOpenModal}
            className="px-5 py-2.5 text-sm font-bold rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition-all shadow-md shadow-emerald-500/20 hover:scale-[1.02]"
          >
            Cadastrar Tutor & Pet +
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
                    <th className="py-4 px-4">Tutor</th>
                    <th className="py-4 px-4">Documento (CPF)</th>
                    <th className="py-4 px-4">Contatos</th>
                    <th className="py-4 px-4">Pacientes (Pets)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light/40">
                  {tutors.map((tutor) => (
                    <tr key={tutor.id} className="hover:bg-white/[0.01] transition-all">
                      {/* Dados do Tutor */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-xs text-emerald-400 font-bold">
                            {tutor.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h5 className="font-semibold text-white">{tutor.name}</h5>
                            <p className="text-[10px] text-slate-500">{tutor.address}</p>
                          </div>
                        </div>
                      </td>

                      {/* CPF */}
                      <td className="py-4 px-4 text-xs font-mono text-slate-400">
                        {tutor.cpf}
                      </td>

                      {/* Contatos */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col gap-0.5 text-xs">
                          <span className="text-slate-200">📱 {tutor.phone}</span>
                          <span className="text-slate-500">✉️ {tutor.email}</span>
                        </div>
                      </td>

                      {/* Pacientes Pets do Tutor */}
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-2">
                          {tutor.pets && tutor.pets.length > 0 ? (
                            tutor.pets.map((pet) => (
                              <div 
                                key={pet.id} 
                                className="glass-panel px-3 py-1.5 flex items-center gap-2 border-emerald-500/10 hover:border-emerald-500/30 transition-all text-xs"
                              >
                                <span>{pet.species === "DOG" ? "🐕" : "🐈"}</span>
                                <div>
                                  <span className="font-bold text-slate-200">{pet.name}</span>
                                  <span className="text-[9px] text-slate-500 block">{pet.breed} • {pet.weight}kg</span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <span className="text-xs text-slate-600 italic">Nenhum pet cadastrado</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {tutors.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-sm text-slate-500 italic">
                        Nenhum pet ou tutor cadastrado nesta clínica.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* 🌟 Modal de Cadastro Atômico Tutor + Pet */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-[fadeIn_0.2s_ease]">
          <div className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8 border-emerald-500/20 shadow-2xl flex flex-col gap-6">
            <header className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold font-display text-white">Cadastrar Novo Paciente & Tutor</h3>
                <p className="text-xs text-slate-400">Insira as informações básicas para integrá-los à rede VetTutor.</p>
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

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {/* Seção 1: Dados do Tutor */}
              <div>
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3 pb-1 border-b border-border-light/40">
                  Etapa 1: Dados do Tutor (Dono)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Nome Completo</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Carlos Alberto Brazil"
                      value={formData.tutorName}
                      onChange={(e) => setFormData({ ...formData, tutorName: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">E-mail de Contato</label>
                    <input
                      type="email"
                      required
                      placeholder="ex: cabrazil@exemplo.com"
                      value={formData.tutorEmail}
                      onChange={(e) => setFormData({ ...formData, tutorEmail: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">WhatsApp / Telefone</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: (11) 98765-4321"
                      value={formData.tutorPhone}
                      onChange={(e) => setFormData({ ...formData, tutorPhone: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">CPF</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: 123.456.789-00"
                      value={formData.tutorCpf}
                      onChange={(e) => setFormData({ ...formData, tutorCpf: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Endereço Residencial</label>
                    <input
                      type="text"
                      required
                      placeholder="Rua, número, bairro, cidade"
                      value={formData.tutorAddress}
                      onChange={(e) => setFormData({ ...formData, tutorAddress: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Seção 2: Dados do Pet */}
              <div>
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3 pb-1 border-b border-border-light/40">
                  Etapa 2: Dados do Paciente (Pet)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Nome do Pet</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Rex"
                      value={formData.petName}
                      onChange={(e) => setFormData({ ...formData, petName: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Espécie</label>
                    <select
                      value={formData.petSpecies}
                      onChange={(e) => setFormData({ ...formData, petSpecies: e.target.value as "DOG" | "CAT" })}
                      className="glass-input px-3 py-2 text-xs"
                    >
                      <option value="DOG">🐕 Cão (DOG)</option>
                      <option value="CAT">🐈 Gato (CAT)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Sexo</label>
                    <select
                      value={formData.petSex}
                      onChange={(e) => setFormData({ ...formData, petSex: e.target.value as "MALE" | "FEMALE" })}
                      className="glass-input px-3 py-2 text-xs"
                    >
                      <option value="MALE">Macho (MALE)</option>
                      <option value="FEMALE">Fêmea (FEMALE)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Raça</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Golden Retriever"
                      value={formData.petBreed}
                      onChange={(e) => setFormData({ ...formData, petBreed: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Data de Nascimento</label>
                    <input
                      type="date"
                      required
                      value={formData.petBirthDate}
                      onChange={(e) => setFormData({ ...formData, petBirthDate: e.target.value })}
                      className="glass-input px-3 py-2 text-xs text-slate-400"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Peso (kg)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="ex: 12.5"
                      value={formData.petWeight}
                      onChange={(e) => setFormData({ ...formData, petWeight: e.target.value })}
                      className="glass-input px-3 py-2 text-xs"
                    />
                  </div>
                </div>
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
                  disabled={actionLoading}
                  className="flex-1 py-3 text-xs font-bold rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-white transition-all flex items-center justify-center hover:scale-[1.01] shadow-md shadow-emerald-500/10"
                >
                  {actionLoading ? "Registrando no banco..." : "Concluir Cadastro de Paciente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
