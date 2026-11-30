"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Sparkles, UserCheck } from "lucide-react";
import type { Delegation, Discipline, Participant } from "@/lib/types";

interface ParticipantDashboardProps {
  participant: Participant;
  delegations: Delegation[];
  disciplines: Discipline[];
  onUpdated: () => Promise<void>;
}

export function ParticipantDashboard({
  participant,
  delegations,
  disciplines,
  onUpdated,
}: ParticipantDashboardProps) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const delegation = delegations.find((d) => d.id === participant.delegationId);

  async function updateProfile(patch: Partial<Participant>) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/participants/${participant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        await onUpdated();
        setMessage("Guardado");
        setTimeout(() => setMessage(null), 2000);
      }
    } finally {
      setSaving(false);
    }
  }

  function toggleDiscipline(disciplineId: string) {
    const exists = participant.disciplineIds.includes(disciplineId);
    const next = exists
      ? participant.disciplineIds.filter((id) => id !== disciplineId)
      : [...participant.disciplineIds, disciplineId];
    void updateProfile({ disciplineIds: next });
  }

  return (
    <div className="rounded-2xl border border-[#DED6C5] bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl text-xl"
            style={{
              backgroundColor: delegation ? `${delegation.color}18` : "#F7F4EC",
              border: `2px solid ${delegation?.color ?? "#006847"}`,
            }}
          >
            {delegation ? delegation.flagEmoji : <UserCheck className="h-5 w-5 text-[#006847]" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-extrabold text-[#161B18]">
                ¡Hola, {participant.name}!
              </h3>
              {participant.isCaptain && (
                <span className="rounded-full bg-[#FDF7E7] px-2 py-0.5 text-[11px] font-bold text-[#A87917] border border-[#A87917]/30">
                  Capitán
                </span>
              )}
              {message && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#006847]/15 px-2 py-0.5 text-[11px] font-bold text-[#006847]">
                  <Check className="h-3 w-3" /> {message}
                </span>
              )}
            </div>
            <p className="text-xs text-[#565F59]">
              {delegation
                ? `${delegation.name} · Paliacate ${delegation.paliacateName}`
                : "Aún sin delegación asignada"}{" "}
              · {participant.disciplineIds.length} prueba(s) seleccionada(s)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3.5 py-2 text-xs font-bold text-[#006847] transition hover:border-[#006847]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {expanded ? "Ocultar mi perfil" : "Elegir equipo y pruebas"}
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4 border-t border-[#EFEAD9] pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#565F59]">
                Mi Delegación
              </label>
              <select
                disabled={saving}
                value={participant.delegationId ?? ""}
                onChange={(e) =>
                  void updateProfile({
                    delegationId: e.target.value || null,
                  })
                }
                className="w-full rounded-xl border border-[#DED6C5] bg-white px-3 py-2 text-sm text-[#161B18] outline-none focus:border-[#006847]"
              >
                <option value="">Sin delegación (esperando Draft)</option>
                {delegations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.flagEmoji} {d.name} ({d.paliacateName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#565F59]">
                Categoría
              </label>
              <select
                disabled={saving}
                value={participant.ageGroup}
                onChange={(e) =>
                  void updateProfile({
                    ageGroup: e.target.value as "adulto" | "nino",
                  })
                }
                className="w-full rounded-xl border border-[#DED6C5] bg-white px-3 py-2 text-sm text-[#161B18] outline-none focus:border-[#006847]"
              >
                <option value="adulto">Adulto</option>
                <option value="nino">Niño / Niña</option>
              </select>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#565F59]">
              Mis pruebas (sin límite por persona · competir es voluntario)
            </p>
            <div className="flex flex-wrap gap-2">
              {disciplines.map((d) => {
                const selected = participant.disciplineIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    disabled={saving}
                    onClick={() => toggleDiscipline(d.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "border-[#006847] bg-[#006847] text-white shadow-xs"
                        : "border-[#DED6C5] bg-[#F7F4EC] text-[#161B18] hover:border-[#006847]/60"
                    }`}
                  >
                    {selected ? "✓ " : "+ "}
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
