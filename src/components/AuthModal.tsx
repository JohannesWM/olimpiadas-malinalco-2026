"use client";

import { useEffect, useState } from "react";
import { Shield, User, X } from "lucide-react";
import type { Delegation, Participant, UserRole } from "@/lib/types";
import { MalinalcoEmblem, Mexico68TrackRule } from "./Mexico68Brand";

export interface AuthUser {
  userId: string;
  name: string;
  role: UserRole;
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  delegations: Delegation[];
  participants?: Participant[];
  onAuthenticated: (user: AuthUser, participant: Participant | null) => void;
  defaultTab?: "participant" | "admin";
}

export function AuthModal({
  isOpen,
  onClose,
  delegations,
  participants = [],
  onAuthenticated,
  defaultTab = "participant",
}: AuthModalProps) {
  const [tab, setTab] = useState<"participant" | "admin">(defaultTab);
  const [participantName, setParticipantName] = useState("");
  const [delegationId, setDelegationId] = useState<string>("");
  const [ageGroup, setAgeGroup] = useState<"adulto" | "nino">("adulto");

  const [adminName, setAdminName] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(defaultTab);
      setError(null);
      setAdminPassword("");
    }
  }, [isOpen, defaultTab]);

  if (!isOpen) return null;

  async function handleParticipantSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: {
        name: string;
        delegationId?: string;
        ageGroup: "adulto" | "nino";
      } = {
        name: participantName,
        ageGroup,
      };
      if (delegationId) {
        payload.delegationId = delegationId;
      }
      const res = await fetch("/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.isAdminAccount) {
          setAdminName(participantName);
          setTab("admin");
        }
        setError(data.error || "No se pudo iniciar sesión.");
        return;
      }
      onAuthenticated(data.user, data.participant);
      onClose();
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: adminName,
          password: adminPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Credenciales inválidas.");
        return;
      }
      onAuthenticated(data.user, null);
      onClose();
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-2xl">
        <Mexico68TrackRule color="crimson" />
        <button
          onClick={onClose}
          className="absolute right-4 top-6 rounded-full p-1.5 text-[#565F59] transition hover:bg-[#F7F4EC] hover:text-[#161B18]"
          aria-label="Cerrar"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6">
          <div className="mb-5">
            <div className="flex items-center gap-2.5">
              <MalinalcoEmblem className="h-8 w-8 shrink-0" />
              <span className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
                Malinalco 2026
              </span>
            </div>
            <h2
              id="auth-modal-title"
              className="mt-2.5 font-display text-2xl font-black text-[#006847]"
            >
              {tab === "participant"
                ? "Entra a las Olimpiadas"
                : "Acceso de Administrador"}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              {tab === "participant"
                ? "Sin contraseñas: solo escribe tu nombre para crear tu cuenta o regresar."
                : "Control total de medallero, horarios, cuadros y delegaciones."}
            </p>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab("participant");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                tab === "participant"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <User className="h-4 w-4" />
              Familiar
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("admin");
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                tab === "admin"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Shield className="h-4 w-4" />
              Administrador
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {tab === "participant" ? (
            <form onSubmit={handleParticipantSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-800">
                  Tu nombre *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  list="confirmed-participants-list"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="Ej. Matias, Sofía Arias..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-[#006847] focus:ring-2 focus:ring-[#006847]/20"
                  autoFocus
                />
                {participants.length > 0 && (
                  <datalist id="confirmed-participants-list">
                    {participants.map((p) => (
                      <option key={p.id} value={p.name} />
                    ))}
                  </datalist>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Categoría
                  </label>
                  <select
                    value={ageGroup}
                    onChange={(e) =>
                      setAgeGroup(e.target.value as "adulto" | "nino")
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-[#D94E28]"
                  >
                    <option value="adulto">Adulto</option>
                    <option value="nino">Niño / Niña</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Delegación (opcional)
                  </label>
                  <select
                    value={delegationId}
                    onChange={(e) => setDelegationId(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-[#D94E28]"
                  >
                    <option value="">Elegir después</option>
                    {delegations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.flagEmoji} {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#006847] px-4 py-3 font-display text-sm font-bold text-white shadow-sm transition hover:bg-[#005238] disabled:opacity-60"
              >
                {loading ? "Entrando..." : "Entrar sin contraseña"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-800">
                  Nombre de administrador
                </label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Ej. Johannes W"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-[#006847] focus:ring-2 focus:ring-[#006847]/20"
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-800">
                  Contraseña
                </label>
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-[#006847] focus:ring-2 focus:ring-[#006847]/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#CE1126] px-4 py-3 font-display text-sm font-bold text-white shadow-sm transition hover:bg-[#A80D1E] disabled:opacity-60"
              >
                {loading ? "Verificando..." : "Iniciar sesión como Admin"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
