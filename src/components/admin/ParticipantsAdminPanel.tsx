"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Search, Shuffle, Sparkles, Trash2, X } from "lucide-react";
import type { Delegation, Participant } from "@/lib/types";

interface ParticipantsAdminPanelProps {
  participants: Participant[];
  delegations: Delegation[];
  busyAction: string | null;
  onCreateParticipant: (payload: {
    name: string;
    ageGroup: "adulto" | "nino";
    delegationId: string | null;
  }) => Promise<boolean>;
  onUpdateParticipant: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onDeleteParticipant: (id: string) => Promise<void>;
  onAutoAssignDraft: () => Promise<void>;
}

export function ParticipantsAdminPanel({
  participants,
  delegations,
  busyAction,
  onCreateParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
  onAutoAssignDraft,
}: ParticipantsAdminPanelProps) {
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<string>("all");
  const [newName, setNewName] = useState("");
  const [newAge, setNewAge] = useState<"adulto" | "nino">("adulto");
  const [newDelId, setNewDelId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [snakeOrder, setSnakeOrder] = useState<Delegation[] | null>(null);

  const unassignedCount = participants.filter((p) => !p.delegationId).length;
  const kidsCount = participants.filter((p) => p.ageGroup === "nino").length;

  function rollSnakeOrder() {
    const shuffled = [...delegations];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setSnakeOrder(shuffled);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const ok = await onCreateParticipant({
      name: newName.trim(),
      ageGroup: newAge,
      delegationId: newDelId || null,
    });
    if (ok) {
      setNewName("");
      setNewAge("adulto");
      setNewDelId("");
    }
  }

  const filtered = participants.filter((p) => {
    const matchesSearch = p.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filterMode === "unassigned") return !p.delegationId;
    if (filterMode === "kids") return p.ageGroup === "nino";
    if (filterMode === "captains") return p.isCaptain;
    if (filterMode !== "all") return p.delegationId === filterMode;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Draft Assistant & Team Capacity Summary */}
      <div className="space-y-4 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-black text-[#006847]">
              Asistente del Draft Olímpico ({participants.length} jugadores)
            </h2>
            <p className="text-xs text-[#565F59]">
              {unassignedCount} sin equipo · {kidsCount} niños registrados · Capacidad total de equipos:{" "}
              {delegations.reduce((sum, d) => sum + d.capacity, 0)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={rollSnakeOrder}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3.5 py-2 font-display text-xs font-bold text-[#006847] transition hover:border-[#006847]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Sortear orden serpiente
            </button>
            {unassignedCount > 0 && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  if (
                    window.confirm(
                      `¿Auto-asignar equilibradamente a los ${unassignedCount} participantes sin delegación? (Reparte niños primero y respeta capacidades)`
                    )
                  ) {
                    void onAutoAssignDraft();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#006847] px-3.5 py-2 font-display text-xs font-bold text-white transition hover:bg-[#005238] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-asignar {unassignedCount} sin equipo
              </button>
            )}
          </div>
        </div>

        {/* Delegation Capacity Chips */}
        <div className="flex flex-wrap gap-1.5">
          {delegations.map((d) => {
            const count = participants.filter((p) => p.delegationId === d.id).length;
            const full = count >= d.capacity;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() =>
                  setFilterMode(filterMode === d.id ? "all" : d.id)
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  filterMode === d.id
                    ? "border-[#006847] bg-[#006847] text-white"
                    : full
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-[#DED6C5] bg-[#F7F4EC] text-[#161B18]"
                }`}
              >
                <span>{d.flagEmoji}</span>
                <span>{d.shortName}</span>
                <span className="tabular-nums">
                  {count}/{d.capacity}
                </span>
              </button>
            );
          })}
        </div>

        {snakeOrder && (
          <div className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC] p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-extrabold uppercase tracking-wider text-[#CE1126]">
                Orden Serpiente Sorteado (Ronda 1: 1→{snakeOrder.length} · Ronda 2: {snakeOrder.length}→1)
              </span>
              <button
                type="button"
                onClick={() => setSnakeOrder(null)}
                className="text-[#565F59] hover:text-[#161B18]"
              >
                Ocultar
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {snakeOrder.map((d, idx) => (
                <span
                  key={d.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C5] bg-white px-2 py-1 font-bold text-[#161B18]"
                >
                  <span className="text-[#CE1126]">#{idx + 1}</span>
                  {d.flagEmoji} {d.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add New Participant Form */}
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-2 rounded-2xl border border-[#DED6C5] bg-white p-4 shadow-xs sm:flex-row sm:items-center"
      >
        <input
          type="text"
          required
          minLength={2}
          maxLength={60}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Agregar nuevo participante..."
          className="flex-1 rounded-xl border border-[#DED6C5] px-3 py-2 text-sm"
        />
        <select
          value={newAge}
          onChange={(e) => setNewAge(e.target.value as "adulto" | "nino")}
          className="rounded-xl border border-[#DED6C5] bg-white px-3 py-2 text-xs font-bold"
        >
          <option value="adulto">Adulto</option>
          <option value="nino">Niño / Niña</option>
        </select>
        <select
          value={newDelId}
          onChange={(e) => setNewDelId(e.target.value)}
          className="rounded-xl border border-[#DED6C5] bg-white px-3 py-2 text-xs font-bold"
        >
          <option value="">Sin delegación</option>
          {delegations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.flagEmoji} {d.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={busyAction !== null}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#006847] px-4 py-2 font-display text-xs font-bold text-white hover:bg-[#005238] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Agregar
        </button>
      </form>

      {/* Search + Filters + Participant Rows */}
      <div className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C5] bg-[#F7F4EC]/70 px-5 py-3.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#565F59]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar jugador por nombre..."
              className="w-full rounded-xl border border-[#DED6C5] bg-white py-1.5 pl-9 pr-3 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {[
              { id: "all", label: `Todos (${participants.length})` },
              { id: "unassigned", label: `Sin equipo (${unassignedCount})` },
              { id: "kids", label: `Niños (${kidsCount})` },
              { id: "captains", label: "Capitanes" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  filterMode === f.id
                    ? "bg-[#006847] text-white"
                    : "bg-white text-[#565F59] border border-[#DED6C5]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-[#565F59]">
            No hay participantes que coincidan con el filtro.
          </p>
        ) : (
          <div className="divide-y divide-[#EFEAD9]">
            {filtered.map((p) => {
              const isEditing = editingId === p.id;
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="flex items-center gap-2 min-w-[160px]">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && editingName.trim().length >= 2) {
                              void onUpdateParticipant(p.id, {
                                name: editingName.trim(),
                              }).then(() => setEditingId(null));
                            }
                          }}
                          className="w-40 rounded-lg border border-[#006847] px-2 py-1 text-xs font-bold"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingName.trim().length < 2) return;
                            void onUpdateParticipant(p.id, {
                              name: editingName.trim(),
                            }).then(() => setEditingId(null));
                          }}
                          className="rounded-lg bg-[#006847] p-1 text-white"
                          title="Guardar nombre"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg bg-[#EFEAD9] p-1 text-[#565F59]"
                          title="Cancelar"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="font-bold text-[#161B18]">{p.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(p.id);
                            setEditingName(p.name);
                          }}
                          className="rounded p-1 text-[#565F59] hover:bg-[#F7F4EC] hover:text-[#006847]"
                          title="Renombrar participante"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <span className="text-xs text-[#565F59]">
                          ({p.disciplineIds.length} pruebas)
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={p.delegationId ?? ""}
                      onChange={(e) =>
                        onUpdateParticipant(p.id, {
                          delegationId: e.target.value || null,
                        })
                      }
                      className="rounded-lg border border-[#DED6C5] bg-white px-2.5 py-1 text-xs"
                    >
                      <option value="">Sin delegación</option>
                      {delegations.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.flagEmoji} {d.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={p.ageGroup}
                      onChange={(e) =>
                        onUpdateParticipant(p.id, {
                          ageGroup: e.target.value,
                        })
                      }
                      className="rounded-lg border border-[#DED6C5] bg-white px-2.5 py-1 text-xs"
                    >
                      <option value="adulto">Adulto</option>
                      <option value="nino">Niño</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateParticipant(p.id, {
                          isCaptain: !p.isCaptain,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        p.isCaptain
                          ? "bg-[#A87917] text-white"
                          : "bg-[#F7F4EC] text-[#565F59] border border-[#DED6C5]"
                      }`}
                    >
                      {p.isCaptain ? "★ Capitán" : "Hacer Capitán"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar a "${p.name}"?`)) {
                          void onDeleteParticipant(p.id);
                        }
                      }}
                      className="rounded-lg p-1.5 text-[#565F59] hover:bg-red-50 hover:text-red-600"
                      title="Eliminar participante"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
