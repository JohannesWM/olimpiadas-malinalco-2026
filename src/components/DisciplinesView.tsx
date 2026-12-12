"use client";

import { useState } from "react";
import { Award, Clock, GitBranch, Star, Users } from "lucide-react";
import { computeJudgeRankings } from "@/lib/standings";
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
  quarter: "Cuartos",
  semi: "Semifinal",
  bronze: "Bronce",
  final: "Gran Final",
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
            16 Disciplinas Oficiales
          </h2>
          <p className="text-xs text-[#565F59]">
            9 pruebas individuales y 7 grupales · Reglas oficiales, podios, cuadros de eliminación y calificaciones de los abuelos
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-[#DED6C5] bg-white p-1 text-xs font-bold">
          {[
            { id: "all", label: "Todas (16)" },
            { id: "individual", label: "Individuales (9)" },
            { id: "grupal", label: "Grupales (7)" },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setFilter(opt.id as "all" | DisciplineCategory)}
              className={`rounded-lg px-3 py-1.5 transition ${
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
            disc.id === "clavados" || disc.id === "batalla-de-baile"
              ? computeJudgeRankings(disc.id, delegations, judgeScores)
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
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      disc.category === "individual"
                        ? "bg-[#006847]/10 text-[#006847]"
                        : "bg-[#CE1126]/10 text-[#CE1126]"
                    }`}
                  >
                    {disc.category}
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

                <p className="mt-3 text-sm leading-relaxed text-stone-700">
                  {disc.rulesSummary}
                </p>
                <p className="mt-2 text-xs text-stone-500">
                  <strong className="text-stone-700">Desempate:</strong>{" "}
                  {disc.tiebreaker}
                </p>
                {disc.notes && (
                  <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 border border-amber-200/70">
                    {disc.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-[#F0E9DD] pt-3.5">
                {awards.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      <Award className="h-3.5 w-3.5 text-[#E8A825]" /> Podio Oficial
                    </p>
                    {(["gold", "silver", "bronze"] as const).map((medal) => {
                      const medalRows = awards.filter((a) => a.medal === medal);
                      return medalRows.map((award) => {
                        const del = delegationMap.get(award.delegationId);
                        return (
                          <div
                            key={award.id}
                            className="flex items-center justify-between rounded-xl bg-[#FAF6EF] px-3 py-1.5 text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#161B18]">
                              <MedalDot type={medal} />
                              {del?.flagEmoji} {del?.name}
                              {award.participantNames.length > 0 && (
                                <span className="font-normal text-[#565F59]">
                                  {" "}
                                  ({award.participantNames.join(", ")})
                                </span>
                              )}
                            </span>
                            {award.scoreLabel && (
                              <span className="font-mono text-[11px] font-bold text-stone-600">
                                {award.scoreLabel}
                              </span>
                            )}
                          </div>
                        );
                      });
                    })}
                  </div>
                ) : (
                  <p className="text-xs italic text-stone-400">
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD1] bg-[#FAF6EF] px-3 py-1.5 text-xs font-bold text-[#1B4D7E] transition hover:border-[#1B4D7E]"
                    >
                      {bracket ? (
                        <>
                          <GitBranch className="h-3.5 w-3.5" />
                          {isExtraOpen ? "Ocultar cuadro" : "Ver cuadro de eliminación"}
                        </>
                      ) : (
                        <>
                          <Star className="h-3.5 w-3.5 text-[#E8A825]" />
                          {isExtraOpen
                            ? "Ocultar tabla de abuelos"
                            : "Ver calificaciones de abuelos"}
                        </>
                      )}
                    </button>

                    {isExtraOpen && bracket && (
                      <div className="mt-3 space-y-3 rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3">
                        {(["prelim", "quarter", "semi", "bronze", "final"] as const).map(
                          (roundKey) => {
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
                                  const delA = m.delegationAId
                                    ? delegationMap.get(m.delegationAId)
                                    : null;
                                  const delB = m.delegationBId
                                    ? delegationMap.get(m.delegationBId)
                                    : null;
                                  return (
                                    <div
                                      key={m.id}
                                      className="flex items-center justify-between gap-2 rounded-lg border border-[#EFEAD9] bg-white px-2.5 py-1.5 text-xs"
                                    >
                                      <span className="w-20 shrink-0 text-[10px] font-bold uppercase text-[#565F59]">
                                        #{m.matchNumber}
                                        {m.court ? ` · ${m.court}` : ""}
                                      </span>
                                      <div className="flex-1 text-right sm:text-left">
                                        <span
                                          className={
                                            m.winnerId && m.winnerId === m.delegationAId
                                              ? "font-bold text-[#006847]"
                                              : "text-[#161B18]"
                                          }
                                        >
                                          {delA ? `${delA.flagEmoji} ${delA.shortName}` : "TBD"}
                                        </span>
                                        <span className="mx-1.5 font-mono text-[#565F59]">
                                          {m.scoreA || "-"} : {m.scoreB || "-"}
                                        </span>
                                        <span
                                          className={
                                            m.winnerId && m.winnerId === m.delegationBId
                                              ? "font-bold text-[#006847]"
                                              : "text-[#161B18]"
                                          }
                                        >
                                          {delB ? `${delB.flagEmoji} ${delB.shortName}` : "TBD"}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          }
                        )}
                      </div>
                    )}

                    {isExtraOpen && judgeRankings.length > 0 && (
                      <div className="mt-3 space-y-1.5 rounded-xl border border-[#E8DFD1] bg-[#FAF6EF]/60 p-3">
                        {judgeRankings.map((r) => (
                          <div
                            key={r.delegation.id}
                            className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs border border-[#F0E9DD]"
                          >
                            <span className="font-bold text-stone-800">
                              #{r.rank} {r.delegation.flagEmoji} {r.delegation.name}
                            </span>
                            <span className="font-mono font-bold text-[#D94E28]">
                              {r.averageTotal.toFixed(2)} pts ({r.judgeCount} juez/es)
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
