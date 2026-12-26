"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Bell,
  Calendar,
  Check,
  Cloud,
  Database,
  Download,
  Flag,
  GitBranch,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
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
  SnapshotSummary,
  StorageDiagnostics,
} from "@/lib/types";
import type { AuthUser } from "./AuthModal";
import { MalinalcoEmblem, MedalDot, Mexico68TrackRule } from "./Mexico68Brand";
import {
  BackupsAdminPanel,
  type LocalBrowserBackup,
} from "./admin/BackupsAdminPanel";
import { BracketAdminPanel } from "./admin/BracketAdminPanel";
import { ParticipantsAdminPanel } from "./admin/ParticipantsAdminPanel";

const LOCAL_BACKUPS_KEY = "malinalco_2026_admin_local_backups_v2";
const MAX_LOCAL_BROWSER_BACKUPS = 8;

type AdminTab =
  | "medals"
  | "schedule"
  | "delegations"
  | "participants"
  | "brackets"
  | "judges"
  | "backups"
  | "announcements";

interface AdminDashboardProps {
  initialState: PublicOlympicsState;
  initialAdmin: AuthUser | null;
}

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
    initialState.disciplines[0]?.id ?? "piedra-papel-tijera"
  );
  const [selectedDelId, setSelectedDelId] = useState(
    initialState.delegations[0]?.id ?? "team-1"
  );
  const [selectedMedal, setSelectedMedal] = useState<MedalType>("gold");
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>([]);
  const [scoreLabel, setScoreLabel] = useState("");

  // Live headline state
  const [headline, setHeadline] = useState(initialState.liveHeadline);

  // New delegation form state
  const [showNewDelForm, setShowNewDelForm] = useState(false);
  const [newDelName, setNewDelName] = useState("");
  const [newDelShort, setNewDelShort] = useState("");
  const [newDelColor, setNewDelColor] = useState("#006847");
  const [newDelPaliacate, setNewDelPaliacate] = useState("");
  const [newDelFlag, setNewDelFlag] = useState("🇲🇽");
  const [newDelCap, setNewDelCap] = useState(5);

  // Judge form state (Dance Battle AI — 4 criterios)
  const judgeDiscId = "dance-battle" as const;
  const [judgeDelId, setJudgeDelId] = useState(
    initialState.delegations[0]?.id ?? "team-1"
  );
  const [judgeName, setJudgeName] = useState("Juez IA");
  const [ritmo, setRitmo] = useState(9);
  const [creatividad, setCreatividad] = useState(9);
  const [tecnica, setTecnica] = useState(9);
  const [espectaculo, setEspectaculo] = useState(9);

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

  // Backups & diagnostics state
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotSummary[]>([]);
  const [localBackups, setLocalBackups] = useState<LocalBrowserBackup[]>([]);
  const [syncing, setSyncing] = useState(false);

  const notify = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fail = (msg: string) => {
    setToast(null);
    setErrorMsg(msg);
  };

  const loadBackups = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/backups", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          diagnostics: StorageDiagnostics;
          snapshots: SnapshotSummary[];
        };
        setDiagnostics(data.diagnostics);
        setSnapshots(data.snapshots ?? []);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) {
        const next: PublicOlympicsState = await res.json();
        setState(next);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const handleManualSync = useCallback(async () => {
    setSyncing(true);
    try {
      await Promise.all([refreshState(), loadBackups()]);
      notify("Datos sincronizados con la nube.");
    } finally {
      setSyncing(false);
    }
  }, [refreshState, loadBackups]);

  const loadAdmins = useCallback(async () => {
    const res = await fetch("/api/admin/admins", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAdminsList(data.admins ?? []);
    }
  }, []);

  // Load admins + backups + saved browser fallback copies on sign-in
  useEffect(() => {
    if (!admin) return;
    void loadAdmins();
    void loadBackups();
    try {
      const raw = window.localStorage.getItem(LOCAL_BACKUPS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalBrowserBackup[];
        if (Array.isArray(parsed)) setLocalBackups(parsed);
      }
    } catch {
      // Ignore private browsing / storage quota errors
    }
  }, [admin, loadAdmins, loadBackups]);

  // Keep backup history fresh whenever opening the Respaldos tab
  useEffect(() => {
    if (admin && tab === "backups") {
      void loadBackups();
    }
  }, [admin, tab, loadBackups]);

  // Keep both admins in sync if Johannes W & Luis A manage events simultaneously
  useEffect(() => {
    if (!admin) return;
    const interval = setInterval(() => {
      void refreshState();
    }, 12000);
    return () => clearInterval(interval);
  }, [admin, refreshState]);

  // Automatic rolling backup inside admin browser localStorage
  useEffect(() => {
    if (!admin) return;
    try {
      const raw = window.localStorage.getItem(LOCAL_BACKUPS_KEY);
      const existing: LocalBrowserBackup[] = raw ? JSON.parse(raw) : [];
      if (Array.isArray(existing) && existing[0]?.savedAt === state.updatedAt) {
        return;
      }
      const entry: LocalBrowserBackup = {
        id: `local-${state.updatedAt}`,
        savedAt: state.updatedAt,
        medals: state.medalAwards.length,
        brackets: state.brackets.length,
        judgeScores: state.judgeScores.length,
        participants: state.participants.length,
        state,
      };
      const next = [
        entry,
        ...(Array.isArray(existing) ? existing : []).filter(
          (item) => item.savedAt !== state.updatedAt
        ),
      ].slice(0, MAX_LOCAL_BROWSER_BACKUPS);
      window.localStorage.setItem(LOCAL_BACKUPS_KEY, JSON.stringify(next));
      setLocalBackups(next);
    } catch {
      // Ignore private browsing / storage quota errors
    }
  }, [admin, state]);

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

  async function handleScheduleField(
    id: string,
    patch: { liveNote?: string; time?: string; location?: string }
  ) {
    const res = await fetch("/api/admin/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (!res.ok) return fail("No se pudo guardar el cambio del programa.");
    await refreshState();
    notify("Programa actualizado.");
  }

  async function handleCreateDelegation(e: React.FormEvent) {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction("new-del");
    try {
      const res = await fetch("/api/admin/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newDelName,
          shortName: newDelShort,
          color: newDelColor,
          paliacateName: newDelPaliacate,
          flagEmoji: newDelFlag,
          capacity: Number(newDelCap),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error || "No se pudo crear la delegación.");
      setNewDelName("");
      setNewDelShort("");
      setNewDelPaliacate("");
      setNewDelCap(5);
      setShowNewDelForm(false);
      await refreshState();
      notify(`Delegación "${data.delegation.name}" creada.`);
    } finally {
      setBusyAction(null);
    }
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

  async function handleDeleteDelegation(id: string, name: string) {
    if (
      !window.confirm(
        `¿Eliminar la delegación "${name}"? Sus integrantes pasarán a "Sin delegación".`
      )
    ) {
      return;
    }
    const res = await fetch(
      `/api/admin/delegations?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return fail(data.error || "No se pudo eliminar la delegación.");
    await refreshState();
    notify(`Delegación "${name}" eliminada.`);
  }

  async function handleCreateParticipant(payload: {
    name: string;
    ageGroup: "adulto" | "nino";
    delegationId: string | null;
  }): Promise<boolean> {
    if (busyAction) return false;
    setBusyAction("new-part");
    try {
      const res = await fetch("/api/admin/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        fail(data.error || "No se pudo crear el participante.");
        return false;
      }
      await refreshState();
      notify(`Participante "${data.participant.name}" agregado.`);
      return true;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAutoAssignDraft() {
    if (busyAction) return;
    setBusyAction("auto-assign");
    try {
      const res = await fetch("/api/admin/participants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "auto-assign" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error || "Error en auto-asignación.");
      await refreshState();
      notify(`${data.assignedCount} participantes asignados equilibradamente.`);
    } finally {
      setBusyAction(null);
    }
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

  async function handleGenerateBracket(
    disciplineId: string,
    delegationIds: string[],
    useOfficialPreset: boolean = false
  ) {
    if (busyAction) return;
    setBusyAction("bracket");
    try {
      const res = await fetch("/api/admin/brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disciplineId,
          delegationIds: useOfficialPreset ? undefined : delegationIds,
          shuffle: !useOfficialPreset,
          useOfficialPreset,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error || "No se pudo generar el cuadro.");
      await refreshState();
      notify(
        useOfficialPreset
          ? "Cuadro oficial del PDF restaurado."
          : `Cuadro sorteado para ${delegationIds.length} equipos.`
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteBracket(disciplineId: string) {
    if (busyAction) return;
    setBusyAction("del-bracket");
    try {
      const res = await fetch(
        `/api/admin/brackets?disciplineId=${encodeURIComponent(disciplineId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) return fail("No se pudo borrar el cuadro.");
      await refreshState();
      notify("Cuadro eliminado.");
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

  async function handlePublishPodium(
    disciplineId: string,
    entries: { delegationId: string; medal: MedalType; scoreLabel?: string }[]
  ) {
    if (busyAction) return;
    setBusyAction("publish-podium");
    try {
      let added = 0;
      for (const entry of entries) {
        const alreadyExists = state.medalAwards.some(
          (a) =>
            a.disciplineId === disciplineId &&
            a.delegationId === entry.delegationId &&
            a.medal === entry.medal
        );
        if (alreadyExists) continue;

        const res = await fetch("/api/admin/results", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            disciplineId,
            delegationId: entry.delegationId,
            medal: entry.medal,
            scoreLabel: entry.scoreLabel,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          return fail(data.error || "Error al publicar medalla del podio.");
        }
        added++;
      }
      await refreshState();
      notify(
        added > 0
          ? `${added} medalla(s) publicadas al Medallero Oficial.`
          : "Todas las medallas de este podio ya estaban publicadas."
      );
    } finally {
      setBusyAction(null);
    }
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
          ritmo: Number(ritmo),
          creatividad: Number(creatividad),
          tecnica: Number(tecnica),
          espectaculo: Number(espectaculo),
        }),
      });
      if (!res.ok) return fail("No se pudo guardar la calificación.");
      await refreshState();
      notify("Calificación IA registrada.");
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

  async function handleDeleteAdmin(id: string, name: string) {
    if (!window.confirm(`¿Eliminar la cuenta de administrador "${name}"?`)) {
      return;
    }
    const res = await fetch(
      `/api/admin/admins?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return fail(data.error || "No se pudo eliminar al administrador.");
    await loadAdmins();
    notify(`Administrador "${name}" eliminado.`);
  }

  function handleExportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `malinalco-2026-respaldo-${new Date()
      .toISOString()
      .slice(0, 16)
      .replace(/[:T]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Respaldo JSON descargado.");
  }

  async function handleCreateSnapshot(label: string) {
    if (busyAction) return;
    setBusyAction("snapshot");
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "snapshot", label }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error || "No se pudo guardar el respaldo.");
      await loadBackups();
      notify(`Punto de guardado creado: "${label}".`);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRestoreSnapshot(snapshotId: string, label: string) {
    if (busyAction) return;
    setBusyAction("restore");
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore-snapshot", snapshotId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error || "No se pudo restaurar el respaldo.");
      await Promise.all([refreshState(), loadBackups()]);
      notify(`Estado restaurado a "${label}".`);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRestoreJson(payload: unknown, sourceLabel: string) {
    if (busyAction) return;
    setBusyAction("restore");
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore-json", payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error || "El respaldo JSON no es válido.");
      await Promise.all([refreshState(), loadBackups()]);
      notify(`Datos restaurados desde ${sourceLabel}.`);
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
    { id: "judges", label: "Dance Battle IA", icon: <Star className="h-4 w-4" /> },
    { id: "backups", label: "Respaldos", icon: <Database className="h-4 w-4" /> },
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

          <div className="flex flex-wrap items-center justify-end gap-2">
            {diagnostics && (
              <button
                type="button"
                onClick={() => setTab("backups")}
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  diagnostics.isDurable
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
                title="Ver estado de persistencia y respaldos"
              >
                <Cloud className="h-3.5 w-3.5" />
                {diagnostics.isDurable
                  ? diagnostics.mirror
                    ? "Nube + Espejo"
                    : "Nube activa"
                  : "Temporal"}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleManualSync()}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-2.5 py-1.5 text-xs font-bold text-[#161B18] hover:border-[#006847] disabled:opacity-60"
              title="Sincronizar cambios con otros administradores"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">Sincronizar</span>
            </button>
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
              className="lg:col-span-5 space-y-4 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs"
            >
              <h2 className="font-display text-lg font-extrabold text-[#161B18]">
                Otorgar Medalla
              </h2>
              <p className="text-xs text-[#565F59]">
                La tabla oficial por puntos se actualiza al instante (Oro 100 pts · Plata 50 pts · Bronce 20 pts). Para empates en podio, registra ambos equipos con la misma medalla.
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
                      { id: "gold", label: "Oro (100 pts)" },
                      { id: "silver", label: "Plata (50 pts)" },
                      { id: "bronze", label: "Bronce (20 pts)" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMedal(m.id)}
                      className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                        selectedMedal === m.id
                          ? "border-[#006847] bg-[#006847] text-white"
                          : "border-[#DED6C5] bg-[#F7F4EC] text-[#161B18]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {delParticipants.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-[#565F59]">
                    Participantes que compitieron (opcional, para ranking individual)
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
                              ? "border-[#006847] bg-[#006847] text-white"
                              : "border-[#DED6C5] bg-[#F7F4EC] text-[#161B18]"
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
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#006847] py-2.5 font-display text-sm font-bold text-white hover:bg-[#005238] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />{" "}
                {busyAction === "medal" ? "Registrando..." : "Registrar Medalla"}
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
              <h2 className="font-display text-lg font-extrabold text-[#161B18]">
                Medallas Registradas ({state.medalAwards.length})
              </h2>
              {state.medalAwards.length === 0 ? (
                <p className="mt-4 text-sm text-[#565F59]">
                  Aún no hay medallas registradas. Usa el formulario para otorgar el primer podio.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#EFEAD9]">
                  {[...state.medalAwards].reverse().map((award) => {
                    const disc = disciplineMap.get(award.disciplineId);
                    const del = delegationMap.get(award.delegationId);
                    return (
                      <div
                        key={award.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-[#161B18]">
                            <MedalDot type={award.medal} />
                            <span>
                              {disc?.name} — {del?.flagEmoji} {del?.name}
                            </span>
                          </div>
                          <p className="text-xs text-[#565F59]">
                            {award.participantNames.length > 0
                              ? `Atletas: ${award.participantNames.join(", ")}`
                              : "Resultado oficial de equipo"}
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
              className="rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs"
            >
              <label className="mb-1.5 block font-display text-sm font-extrabold text-[#161B18]">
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
                  className="rounded-xl bg-[#006847] px-5 py-2 font-display text-sm font-bold text-white hover:bg-[#005238]"
                >
                  Actualizar Banner
                </button>
              </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs">
              <div className="divide-y divide-[#EFEAD9]">
                {state.schedule.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-[#DED6C5] bg-[#F7F4EC] px-2 py-0.5 font-mono text-xs font-bold text-[#161B18]">
                          {item.dayLabel}
                        </span>
                        <input
                          key={`${item.id}-time-${item.time}`}
                          type="text"
                          defaultValue={item.time}
                          aria-label={`Hora de ${item.title}`}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val.length >= 3 && val !== item.time) {
                              void handleScheduleField(item.id, { time: val });
                            }
                          }}
                          className="w-28 rounded-lg border border-[#DED6C5] bg-white px-2 py-0.5 text-center font-mono text-xs font-bold text-[#CE1126]"
                        />
                        <span className="font-display font-bold text-[#161B18]">
                          {item.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          key={`${item.id}-loc-${item.location ?? ""}`}
                          type="text"
                          defaultValue={item.location ?? ""}
                          placeholder="Ubicación..."
                          onBlur={(e) => {
                            if (e.target.value !== (item.location ?? "")) {
                              void handleScheduleField(item.id, {
                                location: e.target.value,
                              });
                            }
                          }}
                          className="w-44 rounded-lg border border-[#DED6C5] bg-[#F7F4EC]/50 px-2.5 py-1 text-xs"
                        />
                        <input
                          key={`${item.id}-${item.liveNote ?? ""}`}
                          type="text"
                          defaultValue={item.liveNote ?? ""}
                          placeholder="Nota en vivo (Enter o salir para guardar)..."
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              const val = (e.target as HTMLInputElement).value;
                              if (val !== (item.liveNote ?? "")) {
                                void handleScheduleField(item.id, { liveNote: val });
                              }
                            }
                          }}
                          onBlur={(e) => {
                            if (e.target.value !== (item.liveNote ?? "")) {
                              void handleScheduleField(item.id, {
                                liveNote: e.target.value,
                              });
                            }
                          }}
                          className="flex-1 min-w-[200px] rounded-lg border border-[#DED6C5] bg-[#F7F4EC]/50 px-2.5 py-1 text-xs"
                        />
                      </div>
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
                              ? "bg-[#CE1126] text-white"
                              : "bg-[#F7F4EC] text-[#565F59] hover:bg-[#EFEAD9]"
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DED6C5] bg-white p-4 shadow-xs">
              <div>
                <h2 className="font-display text-base font-black text-[#006847]">
                  Equipos y Delegaciones ({state.delegations.length})
                </h2>
                <p className="text-xs text-[#565F59]">
                  Crea, edita o elimina delegaciones y ajusta la capacidad (ej. 5, 6 o 7 por equipo).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewDelForm(!showNewDelForm)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#006847] px-3.5 py-2 font-display text-xs font-bold text-white hover:bg-[#005238]"
              >
                <Plus className="h-4 w-4" />
                {showNewDelForm ? "Cancelar" : "Nueva Delegación"}
              </button>
            </div>

            {showNewDelForm && (
              <form
                onSubmit={handleCreateDelegation}
                className="grid gap-3 rounded-2xl border border-[#006847]/30 bg-white p-4 shadow-xs sm:grid-cols-6"
              >
                <input
                  type="color"
                  value={newDelColor}
                  onChange={(e) => setNewDelColor(e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-lg border border-[#DED6C5]"
                />
                <input
                  type="text"
                  required
                  value={newDelFlag}
                  onChange={(e) => setNewDelFlag(e.target.value)}
                  placeholder="Emoji"
                  className="rounded-lg border border-[#DED6C5] px-2.5 py-1.5 text-center text-sm"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newDelName}
                  onChange={(e) => setNewDelName(e.target.value)}
                  placeholder="Nombre del equipo..."
                  className="sm:col-span-2 rounded-lg border border-[#DED6C5] px-3 py-1.5 text-xs font-bold"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={5}
                  value={newDelShort}
                  onChange={(e) => setNewDelShort(e.target.value.toUpperCase())}
                  placeholder="Siglas (3)"
                  className="rounded-lg border border-[#DED6C5] px-2.5 py-1.5 text-center font-mono text-xs font-bold"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newDelPaliacate}
                  onChange={(e) => setNewDelPaliacate(e.target.value)}
                  placeholder="Color paliacate"
                  className="sm:col-span-2 rounded-lg border border-[#DED6C5] px-3 py-1.5 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newDelCap}
                  onChange={(e) => setNewDelCap(Number(e.target.value))}
                  placeholder="Capacidad"
                  className="rounded-lg border border-[#DED6C5] px-3 py-1.5 text-xs font-bold"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="sm:col-span-3 rounded-xl bg-[#006847] py-2 font-display text-xs font-bold text-white hover:bg-[#005238] disabled:opacity-50"
                >
                  Crear Delegación
                </button>
              </form>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {state.delegations.map((del) => (
                <DelegationEditorCard
                  key={del.id}
                  delegation={del}
                  memberCount={
                    state.participants.filter((p) => p.delegationId === del.id)
                      .length
                  }
                  canDelete={state.delegations.length > 2}
                  onSave={handleUpdateDelegation}
                  onDelete={() => handleDeleteDelegation(del.id, del.name)}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: PARTICIPANTS */}
        {tab === "participants" && (
          <ParticipantsAdminPanel
            participants={state.participants}
            delegations={state.delegations}
            busyAction={busyAction}
            onCreateParticipant={handleCreateParticipant}
            onUpdateParticipant={handleUpdateParticipant}
            onDeleteParticipant={handleDeleteParticipant}
            onAutoAssignDraft={handleAutoAssignDraft}
          />
        )}

        {/* TAB 5: BRACKETS */}
        {tab === "brackets" && (
          <BracketAdminPanel
            disciplines={state.disciplines}
            delegations={state.delegations}
            brackets={state.brackets}
            medalAwards={state.medalAwards}
            busyAction={busyAction}
            onGenerateBracket={handleGenerateBracket}
            onDeleteBracket={handleDeleteBracket}
            onUpdateMatch={handleUpdateMatch}
            onPublishPodium={handlePublishPodium}
          />
        )}

        {/* TAB 6: DANCE BATTLE IA */}
        {tab === "judges" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddJudgeScore}
              className="lg:col-span-5 space-y-4 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs"
            >
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#161B18]">
                  Dance Battle · Jueces IA (1–10)
                </h2>
                <p className="mt-1 text-xs text-[#565F59]">
                  Dos minutos por baile. La IA evalúa ritmo, creatividad, técnica y espectáculo.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#565F59]">
                  Equipo
                </label>
                <select
                  value={judgeDelId}
                  onChange={(e) => setJudgeDelId(e.target.value)}
                  className="w-full rounded-xl border border-[#DED6C5] px-3 py-2 text-sm"
                >
                  {state.delegations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.flagEmoji} {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#565F59]">
                  Nombre del Juez IA
                </label>
                <input
                  type="text"
                  required
                  value={judgeName}
                  onChange={(e) => setJudgeName(e.target.value)}
                  className="w-full rounded-xl border border-[#DED6C5] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#565F59]">
                    Ritmo
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={ritmo}
                    onChange={(e) => setRitmo(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DED6C5] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#565F59]">
                    Creativ.
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={creatividad}
                    onChange={(e) => setCreatividad(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DED6C5] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#565F59]">
                    Técnica
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={tecnica}
                    onChange={(e) => setTecnica(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DED6C5] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#565F59]">
                    Espectác.
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={espectaculo}
                    onChange={(e) => setEspectaculo(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#DED6C5] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busyAction === "judge"}
                className="w-full rounded-xl bg-[#006847] py-2.5 font-display text-sm font-bold text-white hover:bg-[#005238] disabled:opacity-60"
              >
                {busyAction === "judge" ? "Guardando..." : "Guardar Calificación"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#161B18]">
                    Ranking en Vivo · Dance Battle
                  </h2>
                  <p className="text-xs text-[#565F59]">
                    Desempate automático por Espectáculo.
                  </p>
                </div>
                {judgeRankings.length > 0 && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => {
                      const podiumEntries = judgeRankings
                        .filter((r) => r.rank >= 1 && r.rank <= 3)
                        .map((r) => ({
                          delegationId: r.delegation.id,
                          medal: (r.rank === 1
                            ? "gold"
                            : r.rank === 2
                            ? "silver"
                            : "bronze") as MedalType,
                          scoreLabel: `${r.averageTotal.toFixed(2)} pts`,
                        }));
                      void handlePublishPodium(judgeDiscId, podiumEntries);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#006847] px-3 py-2 font-display text-xs font-bold text-white hover:bg-[#005238] disabled:opacity-50"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Publicar Top 3 al Medallero
                  </button>
                )}
              </div>

              {judgeRankings.length === 0 ? (
                <p className="text-sm text-[#565F59]">
                  Aún no hay calificaciones registradas para Dance Battle.
                </p>
              ) : (
                <div className="space-y-3">
                  {judgeRankings.map((r) => (
                    <div
                      key={r.delegation.id}
                      className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-extrabold text-[#161B18]">
                          #{r.rank}
                          {r.isTied ? "=" : ""} {r.delegation.flagEmoji}{" "}
                          {r.delegation.name}
                        </span>
                        <span className="font-mono text-sm font-black text-[#CE1126]">
                          {r.averageTotal.toFixed(2)} pts (espectáculo:{" "}
                          {r.tiebreakerAvg.toFixed(2)})
                        </span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {r.scores.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between text-xs text-[#565F59]"
                          >
                            <span>
                              {s.judgeName}: {s.ritmo} / {s.creatividad} /{" "}
                              {s.tecnica} / {s.espectaculo}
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

        {/* TAB 7: BACKUPS & RECOVERY */}
        {tab === "backups" && (
          <BackupsAdminPanel
            state={state}
            diagnostics={diagnostics}
            snapshots={snapshots}
            localBackups={localBackups}
            busyAction={busyAction}
            onCreateSnapshot={handleCreateSnapshot}
            onRestoreSnapshot={handleRestoreSnapshot}
            onRestoreJson={handleRestoreJson}
            onExportJson={handleExportBackup}
            onRefreshBackups={loadBackups}
          />
        )}

        {/* TAB 8: ANNOUNCEMENTS & ADMIN ACCOUNTS */}
        {tab === "announcements" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
              <h2 className="font-display text-lg font-extrabold text-[#161B18]">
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
                    className="rounded-xl bg-[#006847] px-4 py-2 font-display text-xs font-bold text-white hover:bg-[#005238]"
                  >
                    Publicar Aviso
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[#EFEAD9] pt-2">
                {state.announcements.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start justify-between gap-2 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#161B18]">{a.title}</p>
                      <p className="text-[#565F59]">{a.message}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteAnnouncement(a.id)}
                      className="text-[#565F59] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-[#161B18]">
                  Cuentas de Administrador
                </h2>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 font-display text-xs font-bold text-[#006847] hover:border-[#006847]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Respaldo JSON
                </button>
              </div>
              <form onSubmit={handleCreateAdmin} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Nombre del nuevo administrador"
                  className="w-full rounded-xl border border-[#DED6C5] px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPass}
                  onChange={(e) => setNewAdminPass(e.target.value)}
                  placeholder="Contraseña (mínimo 8 caracteres)"
                  className="w-full rounded-xl border border-[#DED6C5] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#006847] py-2.5 font-display text-xs font-bold text-white hover:bg-[#005238]"
                >
                  Agregar Administrador
                </button>
              </form>

              <div className="divide-y divide-[#EFEAD9] pt-2">
                {adminsList.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2 font-bold text-[#161B18]">
                      <Shield className="h-4 w-4 text-[#006847]" />
                      {a.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#565F59]">
                        {a.id === admin.userId ? "Tú" : "Admin"}
                      </span>
                      {a.id !== admin.userId && adminsList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteAdmin(a.id, a.name)}
                          className="rounded-lg p-1 text-[#565F59] hover:bg-red-50 hover:text-red-600"
                          title="Eliminar administrador"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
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
  memberCount,
  canDelete,
  onSave,
  onDelete,
}: {
  delegation: Delegation;
  memberCount: number;
  canDelete: boolean;
  onSave: (del: Delegation) => Promise<void>;
  onDelete: () => Promise<void>;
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
      className="space-y-3 rounded-2xl border border-[#DED6C5] bg-white p-4 shadow-xs"
    >
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={form.color}
          onChange={(e) => setForm({ ...form, color: e.target.value })}
          className="h-9 w-9 cursor-pointer rounded-lg border border-[#DED6C5]"
        />
        <input
          type="text"
          value={form.flagEmoji}
          onChange={(e) => setForm({ ...form, flagEmoji: e.target.value })}
          className="w-12 rounded-lg border border-[#DED6C5] px-2 py-1.5 text-center text-base"
        />
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="flex-1 rounded-lg border border-[#DED6C5] px-2.5 py-1.5 text-sm font-bold"
        />
        <input
          type="text"
          maxLength={5}
          value={form.shortName}
          onChange={(e) =>
            setForm({ ...form, shortName: e.target.value.toUpperCase() })
          }
          className="w-16 rounded-lg border border-[#DED6C5] px-2 py-1.5 text-center font-mono text-xs font-bold"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <input
          type="text"
          value={form.paliacateName}
          onChange={(e) => setForm({ ...form, paliacateName: e.target.value })}
          placeholder="Paliacate"
          className="rounded-lg border border-[#DED6C5] px-2.5 py-1.5 text-xs"
        />
        <input
          type="text"
          value={form.captainName}
          onChange={(e) => setForm({ ...form, captainName: e.target.value })}
          placeholder="Capitán"
          className="rounded-lg border border-[#DED6C5] px-2.5 py-1.5 text-xs"
        />
        <div className="flex items-center gap-1 rounded-lg border border-[#DED6C5] px-2 py-1 text-xs">
          <span className="text-[#565F59] font-semibold">
            {memberCount}/
          </span>
          <input
            type="number"
            min={1}
            max={20}
            value={form.capacity}
            onChange={(e) =>
              setForm({
                ...form,
                capacity: Math.max(1, Math.min(20, Number(e.target.value) || 5)),
              })
            }
            aria-label={`Capacidad de ${form.name}`}
            className="w-10 font-bold text-[#161B18] outline-none"
          />
          <span className="text-[10px] text-[#565F59]">cupo</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={form.motto ?? ""}
          onChange={(e) => setForm({ ...form, motto: e.target.value })}
          placeholder="Lema de la delegación..."
          className="flex-1 rounded-lg border border-[#DED6C5] px-2.5 py-1.5 text-xs"
        />
        {canDelete && (
          <button
            type="button"
            onClick={() => void onDelete()}
            className="rounded-lg p-1.5 text-[#565F59] hover:bg-red-50 hover:text-red-600"
            title="Eliminar delegación"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#006847] px-3.5 py-1.5 font-display text-xs font-bold text-white hover:bg-[#005238] disabled:opacity-60"
        >
          {saving ? "..." : "Guardar"}
        </button>
      </div>
    </form>
  );
}
