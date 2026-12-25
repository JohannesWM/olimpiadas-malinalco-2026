"use client";

import { Crown, Users } from "lucide-react";
import { FOOTBALL_ALLIANCES } from "@/lib/constants";
import type { Delegation, DelegationStanding, Participant } from "@/lib/types";

interface DelegationsViewProps {
  delegations: Delegation[];
  participants: Participant[];
  standings: DelegationStanding[];
}

export function DelegationsView({
  delegations,
  participants,
  standings,
}: DelegationsViewProps) {
  const standingMap = new Map(standings.map((s) => [s.delegation.id, s]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-black text-[#006847]">
            Los {delegations.length} Equipos · {participants.length} Familiares
          </h2>
          <p className="text-xs text-[#565F59]">
            Cada equipo nombra a su capitán · En Fútbol se combinan en 4 equipos de 7 vs 7
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {delegations.map((del) => {
          const members = participants.filter((p) => p.delegationId === del.id);
          const standing = standingMap.get(del.id);
          const alliance = FOOTBALL_ALLIANCES.find((a) =>
            a.teamIds.includes(del.id)
          );
          return (
            <div
              key={del.id}
              className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs transition hover:shadow-md"
            >
              <div
                className="h-2.5 w-full"
                style={{ backgroundColor: del.color }}
              />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-xl"
                      style={{
                        backgroundColor: `${del.color}18`,
                        border: `2px solid ${del.color}`,
                      }}
                    >
                      {del.flagEmoji}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-black text-[#161B18]">
                        {del.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#565F59]">
                        {del.paliacateName} · {del.shortName}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2 py-0.5 text-[11px] font-bold text-[#565F59]">
                    {members.length}/{del.capacity}
                  </span>
                </div>

                {alliance && (
                  <div
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: alliance.color }}
                  >
                    ⚽ Fútbol: {alliance.name} ({alliance.label})
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F4EC] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 truncate font-semibold text-[#161B18]">
                    <Crown className="h-3.5 w-3.5 shrink-0 text-[#A87917]" />
                    <span className="truncate">{del.captainName}</span>
                  </span>
                  {standing && (
                    <span className="shrink-0 font-display font-black tabular-nums text-[#006847]">
                      {standing.points} pts
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#565F59]">
                    <Users className="h-3 w-3" /> Integrantes ({members.length})
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {members.map((m) => (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C5] bg-white px-2 py-0.5 text-xs font-medium text-[#161B18]"
                      >
                        {m.isCaptain && "★ "}
                        {m.name}
                        {m.ageGroup === "nino" && (
                          <span className="text-[10px] font-bold text-[#CE1126]">
                            (niño)
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fútbol 7 vs 7 Combined Teams Banner */}
      <div className="rounded-2xl border border-[#DED6C5] bg-white p-5 shadow-xs">
        <h3 className="font-display text-sm font-black uppercase tracking-wider text-[#006847]">
          ⚽ Equipos Combinados de Fútbol (7 contra 7 · 16:00–17:30)
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FOOTBALL_ALLIANCES.map((a) => (
            <div
              key={a.id}
              className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: a.color }}
                />
                <span className="font-display text-sm font-black text-[#161B18]">
                  {a.name}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#565F59]">
                {a.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
