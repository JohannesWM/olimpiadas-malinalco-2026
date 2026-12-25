"use client";

import { Fragment, useState } from "react";
import { ChevronDown, ChevronUp, Medal, Trophy } from "lucide-react";
import type {
  DelegationStanding,
  Discipline,
  ParticipantStanding,
} from "@/lib/types";
import { MedalDot } from "./Mexico68Brand";

interface MedalTableProps {
  standings: DelegationStanding[];
  participantStandings: ParticipantStanding[];
  disciplines: Discipline[];
}

export function MedalTable({
  standings,
  participantStandings,
  disciplines,
}: MedalTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const disciplineMap = new Map(disciplines.map((d) => [d.id, d]));

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C5] bg-[#F7F4EC] px-3.5 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-[#006847]" />
            <div>
              <h2 className="font-display text-lg font-black text-[#006847]">
                Clasificación Oficial
              </h2>
              <p className="text-xs text-[#565F59]">
                Gana el equipo con mayor puntuación total · Oro 100 pts · Plata 50 pts · Bronce 20 pts
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A87917]/30 bg-[#FDF7E7] px-2.5 py-1 text-[#A87917]">
              <MedalDot type="gold" /> 100 pts
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DED6C5] bg-[#F2F4F3] px-2.5 py-1 text-[#5F6E6A]">
              <MedalDot type="silver" /> 50 pts
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A4522A]/30 bg-[#FBF2ED] px-2.5 py-1 text-[#A4522A]">
              <MedalDot type="bronze" /> 20 pts
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#DED6C5] bg-[#F7F4EC]/50 text-[11px] font-bold uppercase tracking-wider text-[#565F59]">
                <th className="w-8 py-3 pl-2.5 pr-0.5 sm:w-14 sm:pl-5 sm:pr-2">#</th>
                <th className="py-3 px-1 sm:px-2">Equipo</th>
                <th
                  className="py-3 px-1 text-center sm:px-2"
                  title="Medallas de Oro (100 pts)"
                  aria-label="Oro"
                >
                  <span className="inline-flex items-center justify-center gap-1">
                    <MedalDot type="gold" />
                    <span className="hidden sm:inline">Oro</span>
                  </span>
                </th>
                <th
                  className="py-3 px-1 text-center sm:px-2"
                  title="Medallas de Plata (50 pts)"
                  aria-label="Plata"
                >
                  <span className="inline-flex items-center justify-center gap-1">
                    <MedalDot type="silver" />
                    <span className="hidden sm:inline">Plata</span>
                  </span>
                </th>
                <th
                  className="py-3 px-1 text-center sm:px-2"
                  title="Medallas de Bronce (20 pts)"
                  aria-label="Bronce"
                >
                  <span className="inline-flex items-center justify-center gap-1">
                    <MedalDot type="bronze" />
                    <span className="hidden sm:inline">Bronce</span>
                  </span>
                </th>
                <th
                  className="py-3 px-1 text-center sm:px-2"
                  title="Total de medallas"
                  aria-label="Total"
                >
                  <span className="sm:hidden">Tot</span>
                  <span className="hidden sm:inline">Total</span>
                </th>
                <th
                  className="py-3 pl-1 pr-2.5 text-right sm:pl-2 sm:pr-5"
                  title="Puntuación total"
                  aria-label="Puntos"
                >
                  <span className="sm:hidden">Pts</span>
                  <span className="hidden sm:inline">Puntos</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAD9]">
              {standings.map((row) => {
                const isExpanded = expandedId === row.delegation.id;
                const isLeader = row.rank === 1 && row.points > 0;
                return (
                  <Fragment key={row.delegation.id}>
                    <tr
                      onClick={() =>
                        setExpandedId(isExpanded ? null : row.delegation.id)
                      }
                      className={`cursor-pointer transition hover:bg-[#F7F4EC]/80 ${
                        isLeader ? "bg-[#FDF7E7]/60" : ""
                      }`}
                    >
                      <td className="py-2.5 pl-2.5 pr-0.5 font-display text-sm font-extrabold tabular-nums text-[#161B18] sm:py-3.5 sm:pl-5 sm:pr-2 sm:text-base">
                        <div className="flex items-center gap-0.5 sm:gap-1">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs sm:h-7 sm:w-7 sm:text-sm ${
                              row.rank === 1 && row.points > 0
                                ? "bg-[#A87917] text-white"
                                : row.rank === 2 && row.points > 0
                                ? "bg-[#5F6E6A] text-white"
                                : row.rank === 3 && row.points > 0
                                ? "bg-[#A4522A] text-white"
                                : "bg-[#EFEAD9] text-[#565F59]"
                            }`}
                          >
                            {row.rank}
                          </span>
                          {row.isTied && row.points > 0 && (
                            <span
                              className="text-[10px] font-bold text-[#CE1126]"
                              title="Posición empatada"
                            >
                              =
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-1 sm:py-3.5 sm:px-2">
                        <div className="flex items-center gap-1.5 sm:gap-3">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs shadow-xs sm:h-9 sm:w-9 sm:rounded-xl sm:text-lg"
                            style={{
                              backgroundColor: `${row.delegation.color}18`,
                              border: `2px solid ${row.delegation.color}`,
                            }}
                          >
                            {row.delegation.flagEmoji}
                          </span>
                          <div className="min-w-0 max-w-[102px] sm:max-w-none">
                            <div className="flex items-center gap-1 sm:gap-2">
                              <span className="truncate font-display text-xs font-bold text-[#161B18] sm:text-base">
                                {row.delegation.name}
                              </span>
                              <span className="hidden rounded bg-[#F7F4EC] px-1.5 py-0.5 text-[10px] font-bold text-[#565F59] sm:inline">
                                {row.delegation.shortName}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#565F59]" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#565F59]" />
                              )}
                            </div>
                            <p className="truncate text-[10px] text-[#565F59] sm:text-xs">
                              {row.delegation.paliacateName} · {row.memberCount}/
                              {row.delegation.capacity}
                              <span className="hidden sm:inline"> personas</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-1 text-center font-display text-sm font-extrabold tabular-nums text-[#A87917] sm:py-3.5 sm:px-2 sm:text-lg">
                        {row.gold}
                      </td>
                      <td className="py-2.5 px-1 text-center font-display text-sm font-extrabold tabular-nums text-[#5F6E6A] sm:py-3.5 sm:px-2 sm:text-lg">
                        {row.silver}
                      </td>
                      <td className="py-2.5 px-1 text-center font-display text-sm font-extrabold tabular-nums text-[#A4522A] sm:py-3.5 sm:px-2 sm:text-lg">
                        {row.bronze}
                      </td>
                      <td className="py-2.5 px-1 text-center font-display text-sm font-bold tabular-nums text-[#161B18] sm:py-3.5 sm:px-2 sm:text-base">
                        {row.totalMedals}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-1 pr-2.5 text-right font-display text-xs font-black tabular-nums text-[#006847] sm:py-3.5 sm:pl-2 sm:pr-5 sm:text-base">
                        {row.points.toLocaleString("es-MX")}
                        <span className="hidden text-xs font-bold text-[#565F59] sm:inline">
                          {" "}
                          pts
                        </span>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-[#F7F4EC]/70">
                        <td colSpan={7} className="px-3 pb-3.5 pt-1 sm:px-5">
                          <div
                            className="rounded-xl border border-[#DED6C5] bg-white p-3 text-xs"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <p className="font-semibold text-[#161B18]">
                              Capitán: {row.delegation.captainName} ·{" "}
                              {row.delegation.motto ?? row.delegation.paliacateName}
                            </p>
                            {row.awards.length === 0 ? (
                              <p className="mt-1 text-[#565F59]">
                                Aún sin medallas registradas.
                              </p>
                            ) : (
                              <ul className="mt-2 space-y-1">
                                {row.awards.map((award) => {
                                  const disc = disciplineMap.get(
                                    award.disciplineId
                                  );
                                  const pts =
                                    award.medal === "gold"
                                      ? 100
                                      : award.medal === "silver"
                                      ? 50
                                      : 20;
                                  return (
                                    <li
                                      key={award.id}
                                      className="flex flex-wrap items-center justify-between gap-2 text-[#161B18]"
                                    >
                                      <span className="inline-flex items-center gap-1.5">
                                        <MedalDot type={award.medal} />
                                        <strong>{disc?.name}</strong>
                                        <span className="font-bold text-[#006847]">
                                          (+{pts} pts)
                                        </span>
                                        {award.participantNames.length > 0 &&
                                          ` — ${award.participantNames.join(", ")}`}
                                      </span>
                                      {award.scoreLabel && (
                                        <span className="rounded bg-[#F7F4EC] px-1.5 py-0.5 font-mono text-[11px] text-[#565F59]">
                                          {award.scoreLabel}
                                        </span>
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {participantStandings.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-[#DED6C5] bg-[#F7F4EC] px-5 py-4">
            <Medal className="h-5 w-5 text-[#CE1126]" />
            <div>
              <h3 className="font-display text-base font-extrabold text-[#006847]">
                Medallistas Individuales
              </h3>
              <p className="text-xs text-[#565F59]">
                Puntos acumulados por participante etiquetado en podios
              </p>
            </div>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {participantStandings.slice(0, 12).map((p, idx) => (
              <div
                key={p.participantId}
                className="flex items-center justify-between rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xs font-bold text-[#565F59]">
                      #{idx + 1}
                    </span>
                    <span className="truncate font-semibold text-sm text-[#161B18]">
                      {p.name}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[#565F59]">
                    {p.delegationName}
                  </p>
                </div>
                <div className="ml-2 shrink-0 text-right">
                  <div className="flex items-center justify-end gap-2 text-xs font-bold tabular-nums">
                    {p.gold > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#A87917]">
                        <MedalDot type="gold" /> {p.gold}
                      </span>
                    )}
                    {p.silver > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#5F6E6A]">
                        <MedalDot type="silver" /> {p.silver}
                      </span>
                    )}
                    {p.bronze > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#A4522A]">
                        <MedalDot type="bronze" /> {p.bronze}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#006847] tabular-nums">
                    {p.points} pts
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
