"use client";

import { useEffect, useState } from "react";
import { Award, RotateCcw, Shuffle, Trash2 } from "lucide-react";
import { FOOTBALL_ALLIANCES } from "@/lib/constants";
import { resolveBracketSide } from "@/lib/standings";
import type {
  BracketMatch,
  Delegation,
  Discipline,
  DisciplineBracket,
  MedalAward,
  MedalType,
} from "@/lib/types";
import { MedalDot } from "../Mexico68Brand";

interface BracketAdminPanelProps {
  disciplines: Discipline[];
  delegations: Delegation[];
  brackets: DisciplineBracket[];
  medalAwards: MedalAward[];
  busyAction: string | null;
  onGenerateBracket: (
    disciplineId: string,
    delegationIds: string[],
    useOfficialPreset?: boolean
  ) => Promise<void>;
  onDeleteBracket: (disciplineId: string) => Promise<void>;
  onUpdateMatch: (
    disciplineId: string,
    matchId: string,
    patch: { scoreA?: string; scoreB?: string; winnerId?: string | null }
  ) => Promise<void>;
  onPublishPodium: (
    disciplineId: string,
    entries: { delegationId: string; medal: MedalType; scoreLabel?: string }[]
  ) => Promise<void>;
}

const ROUND_ORDER: BracketMatch["round"][] = [
  "prelim",
  "quarter",
  "semi",
  "bronze",
  "final",
];

const ROUND_LABELS: Record<BracketMatch["round"], string> = {
  prelim: "Preliminares",
  quarter: "Cuartos de Final",
  semi: "Semifinales",
  bronze: "Partido por el Bronce",
  final: "Gran Final",
};

function describeBracketShape(count: number): string {
  if (count < 2) return "Selecciona al menos 2 equipos";
  let p = 2;
  while (p * 2 <= count && p * 2 <= 8) p *= 2;
  const prelims = count - p;
  const byes = p - prelims;
  const startLabel = p === 8 ? "cuartos" : p === 4 ? "semifinales" : "final";
  if (prelims === 0) {
    return `${count} equipos → directo a ${startLabel}${count >= 4 ? " + bronce" : ""}`;
  }
  return `${count} equipos → ${prelims} preliminares + ${byes} pases directos a ${startLabel}`;
}

function expandFootballAlliance(id: string): string[] {
  const alliance = FOOTBALL_ALLIANCES.find((a) => a.id === id);
  return alliance ? [...alliance.teamIds] : [id];
}

export function BracketAdminPanel({
  disciplines,
  delegations,
  brackets,
  medalAwards,
  busyAction,
  onGenerateBracket,
  onDeleteBracket,
  onUpdateMatch,
  onPublishPodium,
}: BracketAdminPanelProps) {
  const bracketDisciplines = disciplines.filter((d) => d.hasBracket);
  const [selectedDiscId, setSelectedDiscId] = useState(
    bracketDisciplines[0]?.id ?? "piedra-papel-tijera"
  );
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>(() =>
    delegations.map((d) => d.id)
  );

  // Keep selectedTeamIds in sync if delegations are added/removed
  useEffect(() => {
    const validIds = new Set(delegations.map((d) => d.id));
    setSelectedTeamIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      return kept.length >= 2 ? kept : delegations.map((d) => d.id);
    });
  }, [delegations]);

  const isFootball = selectedDiscId === "futbol";
  const activeBracket = brackets.find((b) => b.disciplineId === selectedDiscId);

  const finalMatch = activeBracket?.matches.find((m) => m.round === "final");
  const bronzeMatch = activeBracket?.matches.find((m) => m.round === "bronze");
  const goldWinnerId = finalMatch?.winnerId ?? null;
  const silverWinnerId =
    goldWinnerId && finalMatch
      ? goldWinnerId === finalMatch.delegationAId
        ? finalMatch.delegationBId
        : finalMatch.delegationAId
      : null;
  const bronzeWinnerId = bronzeMatch?.winnerId ?? null;
  const canPublishPodium = Boolean(goldWinnerId);

  const existingAwardsForDisc = medalAwards.filter(
    (a) => a.disciplineId === selectedDiscId
  );

  const goldSide = resolveBracketSide(goldWinnerId, delegations);
  const silverSide = resolveBracketSide(silverWinnerId, delegations);
  const bronzeSide = resolveBracketSide(bronzeWinnerId, delegations);

  function toggleTeam(id: string) {
    setSelectedTeamIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handlePublish() {
    if (!goldWinnerId) return;
    const entries: {
      delegationId: string;
      medal: MedalType;
      scoreLabel?: string;
    }[] = [];

    const goldLabel =
      finalMatch && (finalMatch.scoreA || finalMatch.scoreB)
        ? `Final ${finalMatch.scoreA || "0"}-${finalMatch.scoreB || "0"}`
        : "Campeón del cuadro";
    const silverLabel =
      finalMatch && (finalMatch.scoreA || finalMatch.scoreB)
        ? `Subcampeón ${finalMatch.scoreA || "0"}-${finalMatch.scoreB || "0"}`
        : "Subcampeón del cuadro";
    const bronzeLabel =
      bronzeMatch && (bronzeMatch.scoreA || bronzeMatch.scoreB)
        ? `Bronce ${bronzeMatch.scoreA || "0"}-${bronzeMatch.scoreB || "0"}`
        : "3er lugar del cuadro";

    const pushMedal = (id: string, medal: MedalType, scoreLabel: string) => {
      const targetIds = isFootball ? expandFootballAlliance(id) : [id];
      for (const delegationId of targetIds) {
        entries.push({ delegationId, medal, scoreLabel });
      }
    };

    pushMedal(goldWinnerId, "gold", goldLabel);
    if (silverWinnerId) pushMedal(silverWinnerId, "silver", silverLabel);
    if (bronzeWinnerId) pushMedal(bronzeWinnerId, "bronze", bronzeLabel);

    await onPublishPodium(selectedDiscId, entries);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-4 rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedDiscId}
              onChange={(e) => setSelectedDiscId(e.target.value)}
              className="rounded-xl border border-[#DED6C5] bg-white px-3 py-2 text-sm font-bold text-[#161B18]"
            >
              {bracketDisciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {String(d.number).padStart(2, "0")}. {d.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => onGenerateBracket(selectedDiscId, [], true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#006847] px-4 py-2 font-display text-xs font-bold text-white transition hover:bg-[#005238] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Cruces oficiales (PDF)
            </button>

            {!isFootball && (
              <button
                type="button"
                disabled={busyAction !== null || selectedTeamIds.length < 2}
                onClick={() =>
                  onGenerateBracket(selectedDiscId, selectedTeamIds, false)
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3.5 py-2 font-display text-xs font-bold text-[#161B18] transition hover:border-[#006847] disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Sortear aleatorio ({selectedTeamIds.length})
              </button>
            )}

            {activeBracket && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  if (
                    window.confirm(
                      "¿Seguro que quieres borrar este cuadro? Se perderán los marcadores actuales."
                    )
                  ) {
                    void onDeleteBracket(selectedDiscId);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Borrar cuadro
              </button>
            )}
          </div>

          <span className="rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 text-xs font-bold text-[#006847]">
            {isFootball
              ? "4 combinados (AZUL, ROJO, VERDE, AMARILLO) → Semis, Bronce y Final"
              : describeBracketShape(selectedTeamIds.length)}
          </span>
        </div>

        {/* Team Participation Selection OR Football Alliances */}
        {isFootball ? (
          <div className="border-t border-[#EFEAD9] pt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#565F59]">
              Combinados oficiales de Fútbol 7 vs 7 (2×7 min)
            </p>
            <div className="flex flex-wrap gap-2">
              {FOOTBALL_ALLIANCES.map((alliance) => (
                <span
                  key={alliance.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold"
                  style={{
                    borderColor: `${alliance.color}55`,
                    backgroundColor: `${alliance.color}12`,
                    color: alliance.color,
                  }}
                >
                  <span>⚽</span>
                  <span>{alliance.name}</span>
                  <span className="font-normal text-[#565F59]">
                    ({alliance.label})
                  </span>
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#565F59]">
              Al publicar el podio de Fútbol, ambos equipos de cada combinado reciben la medalla y sus puntos (Oro 100 · Plata 50 · Bronce 20).
            </p>
          </div>
        ) : (
          <div className="border-t border-[#EFEAD9] pt-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#565F59]">
                Equipos participantes para sorteo aleatorio ({selectedTeamIds.length}/{delegations.length})
              </span>
              <div className="flex gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedTeamIds(delegations.map((d) => d.id))
                  }
                  className="text-[#006847] hover:underline"
                >
                  Todos
                </button>
                <span className="text-[#DED6C5]">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedTeamIds([])}
                  className="text-[#565F59] hover:underline"
                >
                  Ninguno
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {delegations.map((del) => {
                const checked = selectedTeamIds.includes(del.id);
                return (
                  <button
                    key={del.id}
                    type="button"
                    onClick={() => toggleTeam(del.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      checked
                        ? "border-[#006847] bg-[#006847]/10 text-[#006847]"
                        : "border-[#DED6C5] bg-[#F7F4EC]/60 text-[#565F59] opacity-70"
                    }`}
                  >
                    <span>{del.flagEmoji}</span>
                    <span>{del.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1-Click Podium Publisher */}
        {activeBracket && canPublishPodium && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A87917]/35 bg-[#FDF7E7] p-3.5">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-display font-extrabold uppercase tracking-wider text-[#A87917]">
                Podio del Cuadro Listo:
              </span>
              {goldSide && (
                <span className="inline-flex items-center gap-1 font-bold text-[#161B18]">
                  <MedalDot type="gold" /> {goldSide.flagEmoji} {goldSide.name}
                </span>
              )}
              {silverSide && (
                <span className="inline-flex items-center gap-1 font-bold text-[#161B18]">
                  <MedalDot type="silver" /> {silverSide.flagEmoji}{" "}
                  {silverSide.name}
                </span>
              )}
              {bronzeSide && (
                <span className="inline-flex items-center gap-1 font-bold text-[#161B18]">
                  <MedalDot type="bronze" /> {bronzeSide.flagEmoji}{" "}
                  {bronzeSide.name}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#006847] px-3.5 py-2 font-display text-xs font-bold text-white transition hover:bg-[#005238] disabled:opacity-50"
            >
              <Award className="h-3.5 w-3.5" />
              {existingAwardsForDisc.length > 0
                ? "Publicar medallas faltantes al Medallero"
                : "Publicar Podio Oficial al Medallero"}
            </button>
          </div>
        )}
      </div>

      {/* Matches Grouped by Round */}
      {activeBracket ? (
        <div className="space-y-5">
          {ROUND_ORDER.map((roundKey) => {
            const roundMatches = activeBracket.matches.filter(
              (m) => m.round === roundKey
            );
            if (roundMatches.length === 0) return null;

            return (
              <div key={roundKey} className="space-y-2.5">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[#CE1126]">
                  {ROUND_LABELS[roundKey]} ({roundMatches.length})
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {roundMatches.map((m) => {
                    const sideA = resolveBracketSide(
                      m.delegationAId,
                      delegations
                    );
                    const sideB = resolveBracketSide(
                      m.delegationBId,
                      delegations
                    );
                    return (
                      <div
                        key={m.id}
                        className="rounded-2xl border border-[#DED6C5] bg-white p-4 shadow-xs"
                      >
                        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase text-[#565F59]">
                          <span>
                            Partido #{m.matchNumber}
                            {m.scheduledTime ? ` · ${m.scheduledTime}` : ""}
                          </span>
                          {m.court && (
                            <span className="text-[#006847]">{m.court}</span>
                          )}
                        </div>

                        <div className="space-y-2">
                          {[
                            {
                              side: "A" as const,
                              info: sideA,
                              score: m.scoreA,
                              id: m.delegationAId,
                            },
                            {
                              side: "B" as const,
                              info: sideB,
                              score: m.scoreB,
                              id: m.delegationBId,
                            },
                          ].map((row) => (
                            <div
                              key={row.side}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                                m.winnerId && m.winnerId === row.id
                                  ? "border-[#006847] bg-[#006847]/10"
                                  : "border-[#DED6C5] bg-[#F7F4EC]/50"
                              }`}
                            >
                              <span className="truncate text-sm font-bold text-[#161B18]">
                                {row.info
                                  ? `${row.info.flagEmoji} ${row.info.name}`
                                  : "Por definir"}
                              </span>
                              <div className="flex shrink-0 items-center gap-2">
                                <input
                                  key={`${m.id}-${row.side}-${activeBracket.updatedAt}`}
                                  type="text"
                                  defaultValue={row.score}
                                  placeholder="Pts"
                                  onBlur={(e) => {
                                    if (e.target.value === row.score) return;
                                    void onUpdateMatch(selectedDiscId, m.id, {
                                      [row.side === "A" ? "scoreA" : "scoreB"]:
                                        e.target.value,
                                    });
                                  }}
                                  className="w-14 rounded-lg border border-[#DED6C5] bg-white px-2 py-1 text-center font-mono text-xs"
                                />
                                {row.id && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onUpdateMatch(selectedDiscId, m.id, {
                                        winnerId:
                                          m.winnerId === row.id ? null : row.id,
                                      })
                                    }
                                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                      m.winnerId === row.id
                                        ? "bg-[#006847] text-white"
                                        : "border border-[#DED6C5] bg-white text-[#161B18] hover:bg-[#F7F4EC]"
                                    }`}
                                  >
                                    {m.winnerId === row.id
                                      ? "Ganador ✓"
                                      : "Gana"}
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
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DED6C5] bg-white p-8 text-center text-sm text-[#565F59]">
          Usa “Cruces oficiales (PDF)” o “Sortear aleatorio” para generar el cuadro de esta disciplina.
        </div>
      )}
    </div>
  );
}
