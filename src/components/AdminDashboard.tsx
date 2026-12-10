"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Bell,
  Calendar,
  Check,
  Flag,
  GitBranch,
  LogOut,
  Plus,
  Shield,
  Shuffle,
  Star,
  Trash2,
  Tv,
  Users,
} from "lucide-react";
import { computeJudgeRankings } from "@/lib/standings";
import type {
  Delegation,
  MedalType,
  PublicOlympicsState,
  ScheduleStatus,
} from "@/lib/types";
import type { AuthUser } from "./AuthModal";
import { MalinalcoEmblem, Mexico68TrackRule } from "./Mexico68Brand";

type AdminTab =
  | "medals"
  | "schedule"
  | "delegations"
  | "participants"
  | "brackets"
  | "judges"
  | "announcements";

interface AdminDashboardProps {
  initialState: PublicOlympicsState;
  initialAdmin: AuthUser | null;
}

const ROUND_LABELS: Record<string, string> = {
  prelim: "Preliminar",
  quarter: "Cuartos",
  semi: "Semifinal",
  bronze: "Partido Bronce",
  final: "Gran Final",
};

export function AdminDashboard({
  initialState,
  initialAdmin,
}: AdminDashboardProps) {
  const [state, setState] = useState<PublicOlympicsState>(initialState);
  const [admin, setAdmin] = useState<AuthUser | null>(initialAdmin);
  const [tab, setTab] = useState<AdminTab>("medals");
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Login form state
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Medal award form state
  const [selectedDiscId, setSelectedDiscId] = useState(
    initialState.disciplines[0]?.id ?? "carrera-3km"
  );
  const [selectedDelId, setSelectedDelId] = useState(
    initialState.delegations[0]?.id ?? "del-01"
  );
  const [selectedMedal, setSelectedMedal] = useState<MedalType>("gold");
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>([]);
  const [scoreLabel, setScoreLabel] = useState("");

  // Live headline state
  const [headline, setHeadline] = useState(initialState.liveHeadline);

  // Bracket state
  const [bracketDiscId, setBracketDiscId] = useState("futbol");

  // Judge form state
  const [judgeDiscId, setJudgeDiscId] = useState<"clavados" | "batalla-de-baile">(
    "clavados"
  );
  const [judgeDelId, setJudgeDelId] = useState(
    initialState.delegations[0]?.id ?? "del-01"
  );
  const [judgeName, setJudgeName] = useState("Abuela / Yaya");
  const [score1, setScore1] = useState(9);
  const [score2, setScore2] = useState(9);
  const [score3, setScore3] = useState(9);

  // Announcement & Admin creation state
  const [annTitle, setAnnTitle] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annPriority, setAnnPriority] = useState<"info" | "highlight" | "urgent">(
    "highlight"
  );
  const [adminsList, setAdminsList] = useState<
    { id: string; name: string; createdAt: string }[]
  >([]);
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminPass, setNewAdminPass] = useState("");

  const notify = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const fail = (msg: string) => {
    setToast(null);
    setErrorMsg(msg);
  };

  const refreshState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const next: PublicOlympicsState = await res.json();
      setState(next);
    }
  }, []);

  const loadAdmins = useCallback(async () => {
    const res = await fetch("/api/admin/admins", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAdminsList(data.admins ?? []);
    }
  }, []);

  useEffect(() => {
    if (admin) {
      void loadAdmins();
    }
  }, [admin, loadAdmins]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: loginName, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        fail(data.error || "Credenciales inválidas.");
        return;
      }
      setAdmin(data.user);
      await refreshState();
      await loadAdmins();
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAdmin(null);
  }

  // ---- Admin Actions ----
  async function handleAwardMedal(e: React.FormEvent) {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction("medal");
    try {
      const res = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: selectedDiscId,
          delegationId: selectedDelId,
          medal: selectedMedal,
          participantIds: selectedPartIds,
          scoreLabel: scoreLabel.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) return fail(data.error || "Error al registrar medalla.");
      setScoreLabel("");
      setSelectedPartIds([]);
      await refreshState();
      notify("Medalla registrada y medallero actualizado.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteMedal(id: string) {
    const res = await fetch(`/api/admin/results?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return fail("No se pudo eliminar la medalla.");
    await refreshState();
    notify("Medalla eliminada.");
  }

  async function handleUpdateHeadline(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ liveHeadline: headline }),
    });
    if (!res.ok) return fail("No se pudo actualizar el encabezado.");
    await refreshState();
    notify("Encabezado en vivo actualizado.");
  }

  async function handleScheduleStatus(id: string, status: ScheduleStatus) {
    const res = await fetch("/api/admin/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) return fail("No se pudo actualizar el estado del evento.");
    await refreshState();
    notify("Estado del programa actualizado.");
  }

  async function handleScheduleNote(id: string, liveNote: string) {
    const res = await fetch("/api/admin/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, liveNote }),
    });
    if (!res.ok) return fail("No se pudo guardar la nota.");
    await refreshState();
    notify("Nota en vivo guardada.");
  }

  async function handleUpdateDelegation(del: Delegation) {
    const res = await fetch("/api/admin/delegations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(del),
    });
    if (!res.ok) {
      const data = await res.json();
      return fail(data.error || "Error al actualizar delegación.");
    }
    await refreshState();
    notify(`Delegación "${del.name}" actualizada.`);
  }

  async function handleUpdateParticipant(
    id: string,
    patch: Record<string, unknown>
  ) {
    const res = await fetch(`/api/participants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return fail(data.error || "Error al actualizar participante.");
    }
    await refreshState();
    notify("Participante actualizado.");
  }

  async function handleDeleteParticipant(id: string) {
    const res = await fetch(`/api/participants/${id}`, { method: "DELETE" });
    if (!res.ok) return fail("Error al eliminar participante.");
    await refreshState();
    notify("Participante eliminado.");
  }

  async function handleGenerateBracket() {
    if (busyAction) return;
    setBusyAction("bracket");
    try {
      const res = await fetch("/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disciplineId: bracketDiscId, shuffle: true }),
      });
      if (!res.ok) return fail("No se pudo generar el cuadro.");
      await refreshState();
      notify("Cuadro sorteado (3 preliminares + 5 pases directos).");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleUpdateMatch(
    disciplineId: string,
    matchId: string,
    patch: { scoreA?: string; scoreB?: string; winnerId?: string | null }
  ) {
    const res = await fetch("/api/admin/brackets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disciplineId, matchId, ...patch }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return fail(data.error || "No se pudo actualizar el partido.");
    }
    await refreshState();
    notify("Partido actualizado y llaves propagadas.");
  }

  async function handleAddJudgeScore(e: React.FormEvent) {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction("judge");
    try {
      const res = await fetch("/api/admin/judges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId: judgeDiscId,
          delegationId: judgeDelId,
          judgeName,
          creatividad: Number(score1),
          secondCriterion: Number(score2),
          thirdCriterion: Number(score3),
        }),
      });
      if (!res.ok) return fail("No se pudo guardar la calificación.");
      await refreshState();
      notify("Calificación de juez registrada.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteJudgeScore(id: string) {
    const res = await fetch(`/api/admin/judges?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return fail("No se pudo eliminar la calificación.");
    await refreshState();
    notify("Calificación eliminada.");
  }

  async function handleCreateAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction("announcement");
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: annTitle,
          message: annMessage,
          priority: annPriority,
        }),
      });
      if (!res.ok) return fail("No se pudo publicar el aviso.");
      setAnnTitle("");
      setAnnMessage("");
      await refreshState();
      notify("Aviso publicado en vivo.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteAnnouncement(id: string) {
    const res = await fetch(
      `/api/admin/announcements?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) return fail("No se pudo eliminar el aviso.");
    await refreshState();
    notify("Aviso eliminado.");
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction("admin");
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newAdminName, password: newAdminPass }),
      });
      const data = await res.json();
      if (!res.ok) return fail(data.error || "No se pudo crear el administrador.");
      setNewAdminName("");
      setNewAdminPass("");
      await loadAdmins();
      notify(`Administrador "${data.admin.name}" creado.`);
    } finally {
      setBusyAction(null);
    }
  }

  // ---- Unauthenticated Login Screen ----
  if (!admin) {
    return (
      <div className="min-h-screen bg-[#F7F4EC] flex flex-col">
        <Mexico68TrackRule color="crimson" />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#565F59] hover:text-[#006847]"
          >
            <ArrowLeft className="h-4 w-4" /> Volver a las Olimpiadas
          </Link>

          <div className="overflow-hidden rounded-3xl border border-[#DED6C5] bg-white p-7 shadow-lg">
            <div className="flex items-center gap-3">
              <MalinalcoEmblem className="h-11 w-11 shrink-0" />
              <span className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
                Malinalco 2026
              </span>
            </div>
            <h1 className="mt-4 font-display text-2xl font-black text-[#006847]">
              Panel de Administración
            </h1>
            <p className="mt-1 text-sm text-[#565F59]">
              Inicia sesión con tu cuenta de administrador para gestionar el medallero, horarios, delegaciones y cuadros.
            </p>

            {errorMsg && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-stone-800">
                  Nombre de administrador
                </label>
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="Johannes W"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#006847] focus:ring-2 focus:ring-[#006847]/20"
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
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#006847] focus:ring-2 focus:ring-[#006847]/20"
                />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-xl bg-[#006847] py-3 font-display text-sm font-bold text-white shadow-xs transition hover:bg-[#005238] disabled:opacity-60"
              >
                {loggingIn ? "Verificando..." : "Entrar al Centro de Control"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ---- Authenticated Admin Control Center ----
  const delegationMap = new Map(state.delegations.map((d) => [d.id, d]));
  const disciplineMap = new Map(state.disciplines.map((d) => [d.id, d]));
  const delParticipants = state.participants.filter(
    (p) => p.delegationId === selectedDelId
  );
  const bracketDisciplines = state.disciplines.filter((d) => d.hasBracket);
  const activeBracket = state.brackets.find(
    (b) => b.disciplineId === bracketDiscId
  );
  const judgeRankings = computeJudgeRankings(
    judgeDiscId,
    state.delegations,
    state.judgeScores
  );

  const adminTabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: "medals", label: "Medallero", icon: <Award className="h-4 w-4" /> },
    { id: "schedule", label: "Programa", icon: <Calendar className="h-4 w-4" /> },
    { id: "delegations", label: "Delegaciones", icon: <Flag className="h-4 w-4" /> },
    { id: "participants", label: "Participantes", icon: <Users className="h-4 w-4" /> },
    { id: "brackets", label: "Cuadros", icon: <GitBranch className="h-4 w-4" /> },
    { id: "judges", label: "Jueces Abuelos", icon: <Star className="h-4 w-4" /> },
    { id: "announcements", label: "Avisos y Admins", icon: <Bell className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F7F4EC] flex flex-col">
      <Mexico68TrackRule color="crimson" />
      <header className="sticky top-0 z-30 border-b border-[#DED6C5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <MalinalcoEmblem className="h-9 w-9 shrink-0" />
            <div>
              <h1 className="font-display text-base font-black text-[#006847]">
                Centro de Control · Malinalco 2026
              </h1>
              <p className="text-xs text-[#565F59]">
                Conectado como <strong>{admin.name}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 text-xs font-bold text-[#161B18] hover:border-[#006847]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Vista Pública
            </Link>
            <Link
              href="/tv"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 text-xs font-bold text-[#161B18] hover:border-[#006847]"
            >
              <Tv className="h-3.5 w-3.5" /> TV
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" /> Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6">
        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            <Check className="h-4 w-4" /> {toast}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Admin Tabs */}
        <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-[#DED6C5] bg-white p-1.5 shadow-xs">
          {adminTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-bold transition sm:text-sm ${
                tab === t.id
                  ? "bg-[#006847] text-white shadow-xs"
                  : "text-[#565F59] hover:bg-[#F7F4EC] hover:text-[#161B18]"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>

        {/* TAB 1: MEDALS & STANDINGS */}
        {tab === "medals" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAwardMedal}
              className="lg:col-span-5 space-y-4 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs"
            >
              <h2 className="font-display text-lg font-extrabold text-stone-900">
                Otorgar Medalla
              </h2>
              <p className="text-xs text-stone-500">
                El medallero oficial y la bolsa MXN se actualizan al instante. Para empates en podio, registra ambas delegaciones con la misma medalla.
              </p>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-stone-500">
                  Disciplina
                </label>
                <select
                  value={selectedDiscId}
                  onChange={(e) => setSelectedDiscId(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                >
                  {state.disciplines.map((d) => (
                    <option key={d.id} value={d.id}>
                      {String(d.number).padStart(2, "0")}. {d.name} ({d.teamSizeLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-stone-500">
                  Delegación ganadora
                </label>
                <select
                  value={selectedDelId}
                  onChange={(e) => {
                    setSelectedDelId(e.target.value);
                    setSelectedPartIds([]);
                  }}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                >
                  {state.delegations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.flagEmoji} {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-stone-500">
                  Medalla
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "gold", label: "🥇 Oro ($100)" },
                      { id: "silver", label: "🥈 Plata ($50)" },
                      { id: "bronze", label: "🥉 Bronce ($20)" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMedal(m.id)}
                      className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                        selectedMedal === m.id
                          ? "border-[#D94E28] bg-[#D94E28] text-white"
                          : "border-stone-200 bg-[#FAF6EF] text-stone-700"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {delParticipants.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-stone-500">
                    Participantes que compitieron (opcional, para MXN individual)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {delParticipants.map((p) => {
                      const active = selectedPartIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setSelectedPartIds((prev) =>
                              active
                                ? prev.filter((id) => id !== p.id)
                                : [...prev, p.id]
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                            active
                              ? "border-[#1E7F5C] bg-[#1E7F5C] text-white"
                              : "border-stone-200 bg-stone-50 text-stone-700"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-stone-500">
                  Marca / Tiempo / Puntaje (opcional)
                </label>
                <input
                  type="text"
                  value={scoreLabel}
                  onChange={(e) => setScoreLabel(e.target.value)}
                  placeholder="Ej. 14:22 min, 2.35 m, 9.5 pts"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={busyAction === "medal"}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D94E28] py-2.5 font-display text-sm font-bold text-white hover:bg-[#BF401E] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />{" "}
                {busyAction === "medal" ? "Registrando..." : "Registrar Medalla"}
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs">
              <h2 className="font-display text-lg font-extrabold text-stone-900">
                Medallas Registradas ({state.medalAwards.length})
              </h2>
              {state.medalAwards.length === 0 ? (
                <p className="mt-4 text-sm text-stone-500">
                  Aún no hay medallas registradas. Usa el formulario para otorgar el primer podio.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#F0E9DD]">
                  {[...state.medalAwards].reverse().map((award) => {
                    const disc = disciplineMap.get(award.disciplineId);
                    const del = delegationMap.get(award.delegationId);
                    return (
                      <div
                        key={award.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <div className="font-bold text-stone-900">
                            {award.medal === "gold"
                              ? "🥇"
                              : award.medal === "silver"
                              ? "🥈"
                              : "🥉"}{" "}
                            {disc?.name} — {del?.flagEmoji} {del?.name}
                          </div>
                          <p className="text-xs text-stone-500">
                            {award.participantNames.length > 0
                              ? `Atletas: ${award.participantNames.join(", ")}`
                              : "Premio por tamaño base de prueba"}
                            {award.scoreLabel ? ` · ${award.scoreLabel}` : ""}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteMedal(award.id)}
                          className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                          title="Eliminar medalla"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: LIVE SCHEDULE CONTROL */}
        {tab === "schedule" && (
          <div className="space-y-5">
            <form
              onSubmit={handleUpdateHeadline}
              className="rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs"
            >
              <label className="mb-1.5 block font-display text-sm font-extrabold text-stone-900">
                Mensaje principal en vivo (Hero Banner)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="flex-1 rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B4D7E] px-5 py-2 font-display text-sm font-bold text-white hover:bg-[#153C63]"
                >
                  Actualizar Banner
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-[#E8DFD1] bg-white shadow-xs">
              <div className="divide-y divide-[#F0E9DD]">
                {state.schedule.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#FAF6EF] px-2 py-0.5 font-mono text-xs font-bold text-stone-700 border border-[#E8DFD1]">
                          {item.dayLabel} · {item.time}
                        </span>
                        <span className="font-display font-bold text-stone-900">
                          {item.title}
                        </span>
                      </div>
                      <input
                        key={`${item.id}-${item.liveNote ?? ""}`}
                        type="text"
                        defaultValue={item.liveNote ?? ""}
                        placeholder="Agregar nota en vivo (Enter o salir para guardar)..."
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const val = (e.target as HTMLInputElement).value;
                            if (val !== (item.liveNote ?? "")) {
                              void handleScheduleNote(item.id, val);
                            }
                          }
                        }}
                        onBlur={(e) => {
                          if (e.target.value !== (item.liveNote ?? "")) {
                            void handleScheduleNote(item.id, e.target.value);
                          }
                        }}
                        className="mt-2 w-full max-w-md rounded-lg border border-stone-200 bg-[#FAF6EF]/50 px-2.5 py-1 text-xs"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "upcoming", label: "Próximo" },
                          { id: "live", label: "🔴 En Vivo" },
                          { id: "completed", label: "✅ Completado" },
                          { id: "delayed", label: "⏱ Retrasado" },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          onClick={() => handleScheduleStatus(item.id, st.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            item.status === st.id
                              ? "bg-[#D94E28] text-white"
                              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DELEGATIONS */}
        {tab === "delegations" && (
          <div className="grid gap-4 md:grid-cols-2">
            {state.delegations.map((del) => (
              <DelegationEditorCard
                key={del.id}
                delegation={del}
                onSave={handleUpdateDelegation}
              />
            ))}
          </div>
        )}

        {/* TAB 4: PARTICIPANTS */}
        {tab === "participants" && (
          <div className="overflow-hidden rounded-2xl border border-[#E8DFD1] bg-white shadow-xs">
            <div className="border-b border-[#E8DFD1] px-5 py-4">
              <h2 className="font-display text-lg font-extrabold text-stone-900">
                Participantes Registrados ({state.participants.length})
              </h2>
            </div>
            {state.participants.length === 0 ? (
              <p className="p-6 text-sm text-stone-500">
                Aún no se han registrado familiares.
              </p>
            ) : (
              <div className="divide-y divide-[#F0E9DD]">
                {state.participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <span className="font-bold text-stone-900">{p.name}</span>
                      <span className="ml-2 text-xs text-stone-500">
                        ({p.disciplineIds.length} pruebas)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={p.delegationId ?? ""}
                        onChange={(e) =>
                          handleUpdateParticipant(p.id, {
                            delegationId: e.target.value || null,
                          })
                        }
                        className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                      >
                        <option value="">Sin delegación</option>
                        {state.delegations.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.flagEmoji} {d.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={p.ageGroup}
                        onChange={(e) =>
                          handleUpdateParticipant(p.id, {
                            ageGroup: e.target.value,
                          })
                        }
                        className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs"
                      >
                        <option value="adulto">Adulto</option>
                        <option value="nino">Niño</option>
                      </select>

                      <button
                        onClick={() =>
                          handleUpdateParticipant(p.id, {
                            isCaptain: !p.isCaptain,
                          })
                        }
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          p.isCaptain
                            ? "bg-[#E8A825] text-stone-950"
                            : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {p.isCaptain ? "⭐ Capitán" : "Hacer Capitán"}
                      </button>

                      <button
                        onClick={() => handleDeleteParticipant(p.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                        title="Eliminar participante"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: BRACKETS */}
        {tab === "brackets" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={bracketDiscId}
                  onChange={(e) => setBracketDiscId(e.target.value)}
                  className="rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
                >
                  {bracketDisciplines.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleGenerateBracket}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D94E28] px-4 py-2 font-display text-xs font-bold text-white hover:bg-[#BF401E]"
                >
                  <Shuffle className="h-4 w-4" />
                  {activeBracket
                    ? "Re-sortear cuadro (11 equipos)"
                    : "Sortear cuadro (3 prelims + 5 pases)"}
                </button>
              </div>
              <p className="text-xs text-stone-500">
                Al marcar un ganador, avanza automáticamente a la siguiente ronda y los perdedores de semifinal pasan al Partido por el Bronce.
              </p>
            </div>

            {activeBracket ? (
              <div className="grid gap-3 md:grid-cols-2">
                {activeBracket.matches.map((m) => {
                  const delA = m.delegationAId
                    ? delegationMap.get(m.delegationAId)
                    : null;
                  const delB = m.delegationBId
                    ? delegationMap.get(m.delegationBId)
                    : null;
                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-[#E8DFD1] bg-white p-4 shadow-xs"
                    >
                      <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase text-stone-400">
                        <span>
                          {ROUND_LABELS[m.round]} · Partido #{m.matchNumber}
                        </span>
                        {m.court && (
                          <span className="text-[#1B4D7E]">{m.court}</span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {[
                          { side: "A" as const, del: delA, score: m.scoreA, id: m.delegationAId },
                          { side: "B" as const, del: delB, score: m.scoreB, id: m.delegationBId },
                        ].map((row) => (
                          <div
                            key={row.side}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                              m.winnerId && m.winnerId === row.id
                                ? "border-emerald-400 bg-emerald-50"
                                : "border-stone-200 bg-[#FAF6EF]/50"
                            }`}
                          >
                            <span className="text-sm font-bold text-stone-800">
                              {row.del
                                ? `${row.del.flagEmoji} ${row.del.name}`
                                : "Por definir"}
                            </span>
                            <div className="flex items-center gap-2">
                                <input
                                key={`${m.id}-${row.side}-${activeBracket.updatedAt}`}
                                type="text"
                                defaultValue={row.score}
                                placeholder="Pts"
                                onBlur={(e) => {
                                  if (e.target.value === row.score) return;
                                  void handleUpdateMatch(bracketDiscId, m.id, {
                                    [row.side === "A" ? "scoreA" : "scoreB"]:
                                      e.target.value,
                                  });
                                }}
                                className="w-14 rounded-lg border border-stone-300 bg-white px-2 py-1 text-center text-xs font-mono"
                              />
                              {row.id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateMatch(bracketDiscId, m.id, {
                                      winnerId:
                                        m.winnerId === row.id ? null : row.id,
                                    })
                                  }
                                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                                    m.winnerId === row.id
                                      ? "bg-[#1E7F5C] text-white"
                                      : "bg-white border border-stone-300 text-stone-700 hover:bg-stone-100"
                                  }`}
                                >
                                  {m.winnerId === row.id ? "Ganador ✓" : "Gana"}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E8DFD1] bg-white p-8 text-center text-sm text-stone-500">
                Haz clic en “Sortear cuadro” para generar el torneo de 11 equipos.
              </div>
            )}
          </div>
        )}

        {/* TAB 6: ABUELOS JUDGES */}
        {tab === "judges" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddJudgeScore}
              className="lg:col-span-5 space-y-4 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs"
            >
              <h2 className="font-display text-lg font-extrabold text-stone-900">
                Calificaciones de los Abuelos (1–10)
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "clavados", label: "Clavados" },
                    { id: "batalla-de-baile", label: "Batalla de baile" },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setJudgeDiscId(d.id)}
                    className={`rounded-xl border py-2 text-xs font-bold ${
                      judgeDiscId === d.id
                        ? "border-[#1B4D7E] bg-[#1B4D7E] text-white"
                        : "border-stone-200 bg-[#FAF6EF] text-stone-700"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-stone-500">
                  Delegación
                </label>
                <select
                  value={judgeDelId}
                  onChange={(e) => setJudgeDelId(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                >
                  {state.delegations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.flagEmoji} {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-stone-500">
                  Nombre del Juez (Abuelo / Abuela)
                </label>
                <input
                  type="text"
                  required
                  value={judgeName}
                  onChange={(e) => setJudgeName(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-stone-600">
                    Creatividad
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={score1}
                    onChange={(e) => setScore1(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-stone-600">
                    {judgeDiscId === "clavados" ? "Estilo" : "Coordinación"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={score2}
                    onChange={(e) => setScore2(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-stone-600">
                    {judgeDiscId === "clavados" ? "Ejecución" : "Entreten."}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={score3}
                    onChange={(e) => setScore3(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 px-2.5 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#D94E28] py-2.5 font-display text-sm font-bold text-white hover:bg-[#BF401E]"
              >
                Guardar Calificación
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs">
              <h2 className="font-display text-lg font-extrabold text-stone-900">
                Ranking en Vivo ·{" "}
                {judgeDiscId === "clavados" ? "Clavados" : "Batalla de Baile"}
              </h2>
              <p className="text-xs text-stone-500">
                Desempate automático por{" "}
                {judgeDiscId === "clavados" ? "Creatividad" : "Entretenimiento"}.
              </p>

              {judgeRankings.length === 0 ? (
                <p className="text-sm text-stone-500">
                  Aún no hay calificaciones registradas para esta prueba.
                </p>
              ) : (
                <div className="space-y-3">
                  {judgeRankings.map((r) => (
                    <div
                      key={r.delegation.id}
                      className="rounded-xl border border-[#E8DFD1] bg-[#FAF6EF]/60 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-extrabold text-stone-900">
                          #{r.rank}
                          {r.isTied ? "=" : ""} {r.delegation.flagEmoji}{" "}
                          {r.delegation.name}
                        </span>
                        <span className="font-mono text-sm font-black text-[#D94E28]">
                          {r.averageTotal.toFixed(2)} pts (desempate:{" "}
                          {r.tiebreakerAvg.toFixed(2)})
                        </span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {r.scores.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between text-xs text-stone-600"
                          >
                            <span>
                              {s.judgeName}: {s.creatividad} / {s.secondCriterion} /{" "}
                              {s.thirdCriterion}
                            </span>
                            <button
                              onClick={() => handleDeleteJudgeScore(s.id)}
                              className="text-stone-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: ANNOUNCEMENTS & ADMIN ACCOUNTS */}
        {tab === "announcements" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs">
              <h2 className="font-display text-lg font-extrabold text-stone-900">
                Publicar Aviso en Vivo
              </h2>
              <form onSubmit={handleCreateAnnouncement} className="space-y-3">
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Título del aviso..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Mensaje para toda la familia..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={annPriority}
                    onChange={(e) =>
                      setAnnPriority(
                        e.target.value as "info" | "highlight" | "urgent"
                      )
                    }
                    className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold"
                  >
                    <option value="info">Informativo</option>
                    <option value="highlight">Destacado</option>
                    <option value="urgent">Urgente</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#D94E28] px-4 py-2 font-display text-xs font-bold text-white hover:bg-[#BF401E]"
                  >
                    Publicar Aviso
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[#F0E9DD] pt-2">
                {state.announcements.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start justify-between gap-2 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-stone-900">{a.title}</p>
                      <p className="text-stone-600">{a.message}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteAnnouncement(a.id)}
                      className="text-stone-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs">
              <h2 className="font-display text-lg font-extrabold text-stone-900">
                Cuentas de Administrador
              </h2>
              <form onSubmit={handleCreateAdmin} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Nombre del nuevo administrador"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPass}
                  onChange={(e) => setNewAdminPass(e.target.value)}
                  placeholder="Contraseña (mínimo 8 caracteres)"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#1B4D7E] py-2.5 font-display text-xs font-bold text-white hover:bg-[#153C63]"
                >
                  Agregar Administrador
                </button>
              </form>

              <div className="divide-y divide-[#F0E9DD] pt-2">
                {adminsList.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2 font-bold text-stone-800">
                      <Shield className="h-4 w-4 text-[#1B4D7E]" />
                      {a.name}
                    </span>
                    <span className="text-xs text-stone-400">Admin</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function DelegationEditorCard({
  delegation,
  onSave,
}: {
  delegation: Delegation;
  onSave: (del: Delegation) => Promise<void>;
}) {
  const [form, setForm] = useState<Delegation>(delegation);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(delegation);
  }, [delegation]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
          await onSave(form);
        } finally {
          setSaving(false);
        }
      }}
      className="space-y-3 rounded-2xl border border-[#E8DFD1] bg-white p-4 shadow-xs"
    >
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={form.color}
          onChange={(e) => setForm({ ...form, color: e.target.value })}
          className="h-9 w-9 cursor-pointer rounded-lg border border-stone-300"
        />
        <input
          type="text"
          value={form.flagEmoji}
          onChange={(e) => setForm({ ...form, flagEmoji: e.target.value })}
          className="w-12 rounded-lg border border-stone-300 px-2 py-1.5 text-center text-base"
        />
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm font-bold"
        />
        <input
          type="text"
          maxLength={5}
          value={form.shortName}
          onChange={(e) =>
            setForm({ ...form, shortName: e.target.value.toUpperCase() })
          }
          className="w-16 rounded-lg border border-stone-300 px-2 py-1.5 text-center text-xs font-mono font-bold"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <input
          type="text"
          value={form.paliacateName}
          onChange={(e) => setForm({ ...form, paliacateName: e.target.value })}
          placeholder="Paliacate"
          className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
        />
        <input
          type="text"
          value={form.captainName}
          onChange={(e) => setForm({ ...form, captainName: e.target.value })}
          placeholder="Capitán"
          className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
        />
        <select
          value={form.capacity}
          onChange={(e) =>
            setForm({ ...form, capacity: Number(e.target.value) as 5 | 6 })
          }
          className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs font-bold"
        >
          <option value={5}>Equipo de 5</option>
          <option value={6}>Equipo de 6</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={form.motto ?? ""}
          onChange={(e) => setForm({ ...form, motto: e.target.value })}
          placeholder="Lema de la delegación..."
          className="flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#1B4D7E] px-3.5 py-1.5 font-display text-xs font-bold text-white hover:bg-[#153C63] disabled:opacity-60"
        >
          {saving ? "..." : "Guardar"}
        </button>
      </div>
    </form>
  );
}
