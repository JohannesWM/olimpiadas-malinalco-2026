"use client";

import { Crown, Users } from "lucide-react";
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
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-black text-[#006847]">
          Las 11 Delegaciones
        </h2>
        <p className="text-xs text-[#565F59]">
          9 equipos de 5 y 2 equipos de 6 · Cada delegación cuenta con nombre, bandera y paliacate de color
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {delegations.map((del) => {
          const members = participants.filter((p) => p.delegationId === del.id);
          const standing = standingMap.get(del.id);
          return (
            <div
              key={del.id}
              className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs transition hover:shadow-md"
            >
              <div
                className="h-2.5 w-full"
                style={{ backgroundColor: del.color }}
              />
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl"
                      style={{
                        backgroundColor: `${del.color}18`,
                        border: `2px solid ${del.color}`,
                      }}
                    >
                      {del.flagEmoji}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-extrabold text-[#161B18]">
                        {del.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#565F59]">
                        Paliacate {del.paliacateName} · {del.shortName}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2 py-1 text-[11px] font-bold text-[#565F59]">
                    {members.length}/{del.capacity}
                  </span>
                </div>

                {del.motto && (
                  <p className="mt-2.5 text-xs italic text-[#565F59]">
                    “{del.motto}”
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F4EC] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#161B18]">
                    <Crown className="h-3.5 w-3.5 text-[#A87917]" />
                    {del.captainName}
                  </span>
                  {standing && (
                    <span className="font-display font-bold tabular-nums text-[#161B18]">
                      <span className="text-[#A87917]">{standing.gold}O</span>{" "}
                      <span className="text-[#5F6E6A]">{standing.silver}P</span>{" "}
                      <span className="text-[#A4522A]">{standing.bronze}B</span>
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#565F59]">
                    <Users className="h-3 w-3" /> Integrantes registrados
                  </p>
                  {members.length === 0 ? (
                    <p className="text-xs italic text-[#565F59]">
                      Esperando el Draft Olímpico del Viernes 25...
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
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
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
