"use client";

import { useState } from "react";
import { Award, Clock, GitBranch, Star, Users } from "lucide-react";
import { computeJudgeRankings, resolveBracketSide } from "@/lib/standings";
import type {
  Delegation,
  Discipline,
  DisciplineBracket,
  DisciplineCategory,
  JudgeScore,
  MedalAward,
} from "@/lib/types";
import { MedalDot } from "./Mexico68Brand";

interface DisciplinesViewProps {
  disciplines: Discipline[];
  delegations: Delegation[];
  medalAwards: MedalAward[];
  brackets: DisciplineBracket[];
  judgeScores: JudgeScore[];
}

const ROUND_LABELS: Record<string, string> = {
  prelim: "Preliminar",
  quarter: "Cuartos de Final",
  semi: "Semifinales",
  bronze: "Partido por el Bronce",
  final: "Gran Final",
};

const CATEGORY_LABELS: Record<DisciplineCategory, string> = {
  individual: "Individual",
  equipo: "1 por equipo",
  "parejas-relevos": "Parejas y relevos",
  abierta: "Abierta",
};

export function DisciplinesView({
  disciplines,
  delegations,
  medalAwards,
  brackets,
  judgeScores,
}: DisciplinesViewProps) {
  const [filter, setFilter] = useState<"all" | DisciplineCategory>("all");
  const [openExtraId, setOpenExtraId] = useState<string | null>(null);

  const delegationMap = new Map(delegations.map((d) => [d.id, d]));

  const filtered =
    filter === "all"
      ? disciplines
      : disciplines.filter((d) => d.category === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-black text-[#006847]">
            {disciplines.length} Competencias Oficiales
          </h2>
          <p className="text-xs text-[#565F59]">
            Reglas oficiales, horarios, cuadros de eliminación (incl. Fútbol 7 vs 7) y calificación IA de Dance Battle
          </p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-xl border border-[#DED6C5] bg-white p-1 text-xs font-bold">
          {[
            { id: "all", label: `Todas (${disciplines.length})` },
            { id: "individual", label: "Individual" },
            { id: "equipo", label: "1 por equipo" },
            { id: "parejas-relevos", label: "Parejas / Relevos" },
            { id: "abierta", label: "Abierta" },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setFilter(opt.id as "all" | DisciplineCategory)}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                filter === opt.id
                  ? "bg-[#006847] text-white shadow-xs"
                  : "text-[#565F59] hover:text-[#161B18]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((disc) => {
          const awards = medalAwards.filter((a) => a.disciplineId === disc.id);
          const bracket = brackets.find((b) => b.disciplineId === disc.id);
          const judgeRankings =
            disc.id === "dance-battle"
              ? computeJudgeRankings("dance-battle", delegations, judgeScores)
              : [];

          const isExtraOpen = openExtraId === disc.id;

          return (
            <div
              key={disc.id}
              className="flex flex-col justify-between rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs transition hover:border-[#006847]/40"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DED6C5] bg-[#F7F4EC] font-display text-sm font-black text-[#CE1126]">
                      {String(disc.number).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-extrabold text-[#161B18]">
                        {disc.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#565F59]">
                        {disc.block}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      disc.category === "individual"
                        ? "bg-[#006847]/10 text-[#006847]"
                        : disc.category === "equipo"
                        ? "bg-[#1E60C8]/10 text-[#1E60C8]"
                        : disc.category === "parejas-relevos"
                        ? "bg-[#7B4DB8]/10 text-[#7B4DB8]"
                        : "bg-[#CE1126]/10 text-[#CE1126]"
                    }`}
                  >
                    {CATEGORY_LABELS[disc.category]}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#565F59]">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#F7F4EC] px-2 py-1 font-semibold">
                    <Clock className="h-3.5 w-3.5 text-[#CE1126]" />
                    {disc.scheduledTime} ({disc.durationMinutes} min)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#F7F4EC] px-2 py-1 font-semibold">
                    <Users className="h-3.5 w-3.5 text-[#006847]" />
                    {disc.teamSizeLabel}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#161B18]">
                  {disc.rulesSummary}
                </p>
                <p className="mt-2 text-xs text-[#565F59]">
                  <strong className="text-[#161B18]">Desempate:</strong>{" "}
                  {disc.tiebreaker}
                </p>
                {disc.notes && (
                  <p className="mt-1.5 rounded-lg border border-[#A87917]/30 bg-[#FDF7E7] px-2.5 py-1 text-xs font-medium text-[#161B18]">
                    {disc.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-[#EFEAD9] pt-3.5">
                {awards.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#565F59]">
                      <Award className="h-3.5 w-3.5 text-[#A87917]" /> Podio Oficial
                    </p>
                    {(["gold", "silver", "bronze"] as const).map((medal) => {
                      const medalRows = awards.filter((a) => a.medal === medal);
                      return medalRows.map((award) => {
                        const del = delegationMap.get(award.delegationId);
                        const pts =
                          medal === "gold" ? 100 : medal === "silver" ? 50 : 20;
                        return (
                          <div
                            key={award.id}
                            className="flex items-center justify-between rounded-xl bg-[#F7F4EC] px-3 py-1.5 text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#161B18]">
                              <MedalDot type={medal} />
                              {del?.flagEmoji} {del?.name}
                              <span className="font-bold text-[#006847]">
                                (+{pts} pts)
                              </span>
                              {award.participantNames.length > 0 && (
                                <span className="font-normal text-[#565F59]">
                                  ({award.participantNames.join(", ")})
                                </span>
                              )}
                            </span>
                            {award.scoreLabel && (
                              <span className="font-mono text-[11px] font-bold text-[#565F59]">
                                {award.scoreLabel}
                              </span>
                            )}
                          </div>
                        );
                      });
                    })}
                  </div>
                ) : (
                  <p className="text-xs italic text-[#565F59]">
                    Podio aún por disputarse.
                  </p>
                )}

                {(bracket || judgeRankings.length > 0) && (
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenExtraId(isExtraOpen ? null : disc.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 text-xs font-bold text-[#006847] transition hover:border-[#006847]"
                    >
                      {bracket ? (
                        <>
                          <GitBranch className="h-3.5 w-3.5" />
                          {isExtraOpen
                            ? "Ocultar cuadro"
                            : "Ver cuadro de eliminación"}
                        </>
                      ) : (
                        <>
                          <Star className="h-3.5 w-3.5 text-[#A87917]" />
                          {isExtraOpen
                            ? "Ocultar calificaciones IA"
                            : "Ver calificaciones IA"}
                        </>
                      )}
                    </button>

                    {isExtraOpen && bracket && (
                      <div className="mt-3 space-y-3 rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3">
                        {(
                          ["prelim", "quarter", "semi", "bronze", "final"] as const
                        ).map((roundKey) => {
                          const roundMatches = bracket.matches.filter(
                            (m) => m.round === roundKey
                          );
                          if (roundMatches.length === 0) return null;
                          return (
                            <div key={roundKey} className="space-y-1.5">
                              <p className="font-display text-[10px] font-extrabold uppercase tracking-wider text-[#CE1126]">
                                {ROUND_LABELS[roundKey]}
                              </p>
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
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EFEAD9] bg-white px-2.5 py-1.5 text-xs"
                                  >
                                    <span className="shrink-0 text-[10px] font-bold uppercase text-[#565F59]">
                                      #{m.matchNumber}
                                      {m.scheduledTime
                                        ? ` · ${m.scheduledTime}`
                                        : m.court
                                        ? ` · ${m.court}`
                                        : ""}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={
                                          m.winnerId && m.winnerId === m.delegationAId
                                            ? "font-bold text-[#006847]"
                                            : "text-[#161B18]"
                                        }
                                      >
                                        {sideA
                                          ? `${sideA.flagEmoji} ${sideA.shortName}`
                                          : "TBD"}
                                      </span>
                                      <span className="font-mono text-[#565F59]">
                                        {m.scoreA || "-"} : {m.scoreB || "-"}
                                      </span>
                                      <span
                                        className={
                                          m.winnerId && m.winnerId === m.delegationBId
                                            ? "font-bold text-[#006847]"
                                            : "text-[#161B18]"
                                        }
                                      >
                                        {sideB
                                          ? `${sideB.flagEmoji} ${sideB.shortName}`
                                          : "TBD"}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {isExtraOpen && judgeRankings.length > 0 && (
                      <div className="mt-3 space-y-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/60 p-3">
                        {judgeRankings.map((r) => (
                          <div
                            key={r.delegation.id}
                            className="flex items-center justify-between rounded-lg border border-[#EFEAD9] bg-white px-3 py-1.5 text-xs"
                          >
                            <span className="font-bold text-[#161B18]">
                              #{r.rank} {r.delegation.flagEmoji}{" "}
                              {r.delegation.name}
                            </span>
                            <span className="font-mono font-bold text-[#CE1126]">
                              {r.averageTotal.toFixed(2)} pts ({r.judgeCount}{" "}
                              eval.)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
