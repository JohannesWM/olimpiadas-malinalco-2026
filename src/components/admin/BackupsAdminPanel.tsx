"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  FileSpreadsheet,
  HardDrive,
  History,
  RotateCcw,
  Upload,
} from "lucide-react";
import type {
  PublicOlympicsState,
  SnapshotSummary,
  StorageDiagnostics,
} from "@/lib/types";

export interface LocalBrowserBackup {
  id: string;
  savedAt: string;
  medals: number;
  brackets: number;
  judgeScores: number;
  participants: number;
  state: PublicOlympicsState;
}

interface BackupsAdminPanelProps {
  state: PublicOlympicsState;
  diagnostics: StorageDiagnostics | null;
  snapshots: SnapshotSummary[];
  localBackups: LocalBrowserBackup[];
  busyAction: string | null;
  onCreateSnapshot: (label: string) => Promise<void>;
  onRestoreSnapshot: (snapshotId: string, label: string) => Promise<void>;
  onRestoreJson: (payload: unknown, sourceLabel: string) => Promise<void>;
  onExportJson: () => void;
  onRefreshBackups: () => Promise<void>;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("es-MX", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvReport(state: PublicOlympicsState) {
  const disciplineMap = new Map(state.disciplines.map((d) => [d.id, d.name]));
  const delegationMap = new Map(state.delegations.map((d) => [d.id, d.name]));

  const lines: string[] = [];
  lines.push("CLASIFICACION GENERAL POR EQUIPOS - MALINALCO 2026");
  lines.push("Posición,Empate,Equipo,Puntos,Oro,Plata,Bronce,Total Medallas,Miembros");
  for (const row of state.standings) {
    lines.push(
      [
        row.rank,
        row.isTied ? "Sí" : "No",
        row.delegation.name,
        row.points,
        row.gold,
        row.silver,
        row.bronze,
        row.totalMedals,
        row.memberCount,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  lines.push("");
  lines.push("MEDALLAS REGISTRADAS");
  lines.push("Fecha,Disciplina,Equipo,Medalla,Atletas,Marca,Otorgado por");
  for (const award of state.medalAwards) {
    lines.push(
      [
        formatDateTime(award.awardedAt),
        disciplineMap.get(award.disciplineId) ?? award.disciplineId,
        delegationMap.get(award.delegationId) ?? award.delegationId,
        award.medal === "gold" ? "Oro" : award.medal === "silver" ? "Plata" : "Bronce",
        award.participantNames.join(" | "),
        award.scoreLabel ?? "",
        award.awardedBy,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  lines.push("");
  lines.push("RANKING INDIVIDUAL");
  lines.push("Participante,Equipo,Puntos,Oro,Plata,Bronce,Total Medallas");
  for (const row of state.participantStandings) {
    lines.push(
      [
        row.name,
        row.delegationName,
        row.points,
        row.gold,
        row.silver,
        row.bronze,
        row.totalMedals,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  // UTF-8 BOM ensures Excel/Numbers/Google Sheets open Spanish accents properly
  const blob = new Blob([`\uFEFF${lines.join("\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `malinalco-2026-resultados-${new Date()
    .toISOString()
    .slice(0, 16)
    .replace(/[:T]/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadJsonObject(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BackupsAdminPanel({
  state,
  diagnostics,
  snapshots,
  localBackups,
  busyAction,
  onCreateSnapshot,
  onRestoreSnapshot,
  onRestoreJson,
  onExportJson,
  onRefreshBackups,
}: BackupsAdminPanelProps) {
  const [label, setLabel] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (
        !window.confirm(
          `¿Restaurar los datos desde "${file.name}"? Antes se guardará un auto-respaldo del estado actual.`
        )
      ) {
        return;
      }
      await onRestoreJson(parsed, file.name);
    } catch {
      setImportError("El archivo seleccionado no es un JSON válido.");
    }
  }

  return (
    <div className="space-y-5">
      {/* 1. Storage Persistence Health */}
      <div className="rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {diagnostics?.isDurable ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Persistencia en la nube activa
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {diagnostics ? "Almacenamiento temporal" : "Consultando estado..."}
                </span>
              )}
              {diagnostics?.mode === "neon+blob" && (
                <span className="rounded-full border border-[#006847]/30 bg-[#006847]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#006847]">
                  Doble respaldo automático
                </span>
              )}
            </div>
            <h2 className="font-display text-lg font-extrabold text-[#161B18]">
              Centro de Respaldos y Recuperación
            </h2>
            <p className="text-xs text-[#565F59]">
              Cada cambio se guarda automáticamente en la base de datos y genera un punto de recuperación para que nunca pierdas resultados.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void onRefreshBackups()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 text-xs font-bold text-[#161B18] hover:border-[#006847]"
          >
            <History className="h-3.5 w-3.5" />
            Actualizar historial
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#565F59]">
              <Database className="h-3.5 w-3.5 text-[#006847]" /> Base Principal
            </div>
            <p className="mt-1 text-sm font-bold text-[#161B18]">
              {diagnostics?.primary ?? "Cargando..."}
            </p>
          </div>

          <div className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#565F59]">
              <Cloud className="h-3.5 w-3.5 text-[#006847]" /> Espejo en la Nube
            </div>
            <p className="mt-1 text-sm font-bold text-[#161B18]">
              {diagnostics?.mirror ?? "No configurado"}
            </p>
          </div>

          <div className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#565F59]">
              <History className="h-3.5 w-3.5 text-[#006847]" /> Puntos en Servidor
            </div>
            <p className="mt-1 text-sm font-bold text-[#161B18]">
              {snapshots.length} respaldo(s)
            </p>
          </div>

          <div className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#565F59]">
              <HardDrive className="h-3.5 w-3.5 text-[#006847]" /> Último Guardado
            </div>
            <p className="mt-1 text-sm font-bold text-[#161B18]">
              {formatDateTime(diagnostics?.lastSavedAt ?? state.updatedAt)}
            </p>
          </div>
        </div>

        {diagnostics?.lastMirrorError && (
          <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <strong>Aviso del espejo:</strong> {diagnostics.lastMirrorError}. Tus datos siguen seguros en la base principal.
          </div>
        )}
      </div>

      {/* 2. Quick Backup / Export / Import Actions */}
      <div className="grid gap-4 lg:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onCreateSnapshot(label.trim() || "Respaldo manual");
            setLabel("");
          }}
          className="space-y-3 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs"
        >
          <h3 className="font-display text-base font-extrabold text-[#161B18]">
            Crear punto de guardado ahora
          </h3>
          <p className="text-xs text-[#565F59]">
            Ideal antes de un bloque importante (ej. &ldquo;Antes de Fútbol&rdquo; o &ldquo;Antes de Premiación&rdquo;).
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={80}
              placeholder="Ej. Antes de semifinales de Fútbol"
              className="flex-1 rounded-xl border border-[#DED6C5] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busyAction !== null}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#006847] px-4 py-2 font-display text-xs font-bold text-white hover:bg-[#005238] disabled:opacity-50"
            >
              <BookmarkPlus className="h-4 w-4" />
              {busyAction === "snapshot" ? "Guardando..." : "Guardar punto"}
            </button>
          </div>
        </form>

        <div className="space-y-3 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
          <h3 className="font-display text-base font-extrabold text-[#161B18]">
            Exportar o Restaurar archivo
          </h3>
          <p className="text-xs text-[#565F59]">
            Descarga copias fuera de internet (JSON para restaurar todo, CSV para Excel / Google Sheets).
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3.5 py-2 font-display text-xs font-bold text-[#006847] hover:border-[#006847]"
            >
              <Download className="h-4 w-4" />
              Respaldo JSON
            </button>
            <button
              type="button"
              onClick={() => downloadCsvReport(state)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3.5 py-2 font-display text-xs font-bold text-[#161B18] hover:border-[#006847]"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Tabla CSV (Excel)
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#161B18] px-3.5 py-2 font-display text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              Importar JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
          </div>
          {importError && (
            <p className="text-xs font-semibold text-red-600">{importError}</p>
          )}
        </div>
      </div>

      {/* 3. Server Snapshot History */}
      <div className="rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold text-[#161B18]">
              Historial en el Servidor ({snapshots.length})
            </h3>
            <p className="text-xs text-[#565F59]">
              Al restaurar cualquier punto, el sistema primero guarda un auto-respaldo del estado actual para que puedas deshacerlo.
            </p>
          </div>
        </div>

        {snapshots.length === 0 ? (
          <p className="text-sm text-[#565F59]">
            Aún no hay puntos de guardado registrados. Crea uno arriba o realiza cualquier actualización.
          </p>
        ) : (
          <div className="divide-y divide-[#EFEAD9] max-h-96 overflow-y-auto pr-1">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#161B18]">
                      {snap.label}
                    </span>
                    <span className="rounded border border-[#DED6C5] bg-[#F7F4EC] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#565F59]">
                      {snap.source}
                    </span>
                  </div>
                  <p className="text-[#565F59]">
                    {formatDateTime(snap.createdAt)} · {snap.medals} medallas ·{" "}
                    {snap.brackets} cuadros · {snap.judgeScores} votos IA ·{" "}
                    {snap.participants} familiares
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => {
                    if (
                      window.confirm(
                        `¿Restaurar el respaldo "${snap.label}" del ${formatDateTime(
                          snap.createdAt
                        )}? El estado actual se guardará primero automáticamente.`
                      )
                    ) {
                      void onRestoreSnapshot(snap.id, snap.label);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 font-display text-xs font-bold text-[#161B18] hover:border-[#CE1126] hover:text-[#CE1126] disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Emergency Browser localStorage Backups */}
      <div className="rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
        <h3 className="font-display text-base font-extrabold text-[#161B18]">
          Copia de Emergencia en este Navegador ({localBackups.length})
        </h3>
        <p className="mt-0.5 text-xs text-[#565F59]">
          Tu navegador guarda automáticamente las últimas 8 versiones localmente como respaldo adicional sin conexión.
        </p>

        {localBackups.length === 0 ? (
          <p className="mt-3 text-sm text-[#565F59]">
            Aún no hay copias locales en este dispositivo.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#EFEAD9]">
            {localBackups.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-[#161B18]">
                    {formatDateTime(item.savedAt)}
                  </span>
                  <span className="ml-2 text-[#565F59]">
                    {item.medals} medallas · {item.brackets} cuadros ·{" "}
                    {item.judgeScores} votos IA · {item.participants} familiares
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadJsonObject(
                        item.state,
                        `malinalco-2026-local-${item.savedAt
                          .slice(0, 16)
                          .replace(/[:T]/g, "-")}.json`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2.5 py-1 font-bold text-[#161B18] hover:border-[#006847]"
                  >
                    <Download className="h-3 w-3" /> Descargar
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => {
                      if (
                        window.confirm(
                          `¿Subir y restaurar la copia local del ${formatDateTime(
                            item.savedAt
                          )} al servidor?`
                        )
                      ) {
                        void onRestoreJson(item.state, "copia local del navegador");
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2.5 py-1 font-bold text-[#006847] hover:border-[#006847] disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" /> Restaurar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
