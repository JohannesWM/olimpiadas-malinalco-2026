"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Radio, Trophy } from "lucide-react";
import type { PublicOlympicsState } from "@/lib/types";
import { MalinalcoEmblem, MedalDot, Mexico68TrackRule } from "./Mexico68Brand";

export function TvBoard({
  initialState,
}: {
  initialState: PublicOlympicsState;
}) {
  const [state, setState] = useState<PublicOlympicsState>(initialState);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) {
        setState(await res.json());
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      void refresh();
    }, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  const liveEvent = state.schedule.find((s) => s.status === "live");
  const nextEvents = state.schedule
    .filter((s) => s.status === "upcoming")
    .slice(0, 4);
  const latestAnnouncement = state.announcements[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#003B28] text-[#F7F4EC]">
      <Mexico68TrackRule color="crimson" />

      {/* Top TV Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F7F4EC]/15 px-6 py-3.5 lg:flex-nowrap lg:px-8">
        <div className="flex min-w-0 items-center gap-3.5">
          <MalinalcoEmblem variant="light" className="h-11 w-11 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-black tracking-tight text-white lg:text-2xl xl:text-3xl">
              I OLIMPIADAS FAMILIARES ·{" "}
              <span className="text-[#F7F4EC]">MALINALCO 2026</span>
            </h1>
            <p className="truncate text-xs font-bold uppercase tracking-[0.16em] text-[#F7F4EC]/75">
              Arias / Salazar · Medallero Oficial en Vivo · Camper Club
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F7F4EC]/25 bg-[#006847] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#CE1126]" />
            En Vivo ·{" "}
            {new Date(state.updatedAt).toLocaleTimeString("es-MX", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              timeZone: "America/Mexico_City",
            })}
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F7F4EC]/20 bg-[#005238] px-3 py-2 text-xs font-bold text-[#F7F4EC] transition hover:bg-[#006847]"
          >
            <ArrowLeft className="h-4 w-4" />
            Salir de TV
          </Link>
        </div>
      </header>

      {/* Main Broadcast Grid */}
      <main className="grid flex-1 gap-5 p-5 lg:grid-cols-12 lg:p-8">
        {/* Left: Huge Official Medal Table */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F7F4EC]/15 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-6 w-6 text-[#E8A825]" />
              <h2 className="font-display text-xl font-black uppercase tracking-wide text-white">
                Medallero General
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#F7F4EC]/80">
              Pruebas completadas: {state.summary.completedDisciplines}/
              {state.summary.totalDisciplines} · Bolsa entregada: $
              {state.summary.totalPrizePoolMxn.toLocaleString("es-MX")} MXN
            </span>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#F7F4EC]/15 text-xs font-bold uppercase tracking-wider text-[#F7F4EC]/75">
                  <th className="w-16 py-3 pl-6 pr-2">#</th>
                  <th className="py-3 px-3">Delegación</th>
                  <th className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1.5 text-[#F7F4EC]">
                      <MedalDot type="gold" /> Oro
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1.5 text-[#F7F4EC]">
                      <MedalDot type="silver" /> Plata
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1.5 text-[#F7F4EC]">
                      <MedalDot type="bronze" /> Bronce
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center">Total</th>
                  <th className="py-3 pl-3 pr-6 text-right text-[#F7F4EC]">
                    MXN
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F7F4EC]/10">
                {state.standings.map((row) => (
                  <tr
                    key={row.delegation.id}
                    className={
                      row.rank === 1 && row.totalMedals > 0
                        ? "bg-[#A87917]/20"
                        : ""
                    }
                  >
                    <td className="py-2.5 pl-6 pr-2 font-display text-lg font-black tabular-nums text-white">
                      {row.rank}
                      {row.isTied && row.totalMedals > 0 ? "=" : ""}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                          style={{ backgroundColor: row.delegation.color }}
                        />
                        <span className="text-lg">{row.delegation.flagEmoji}</span>
                        <span className="font-display text-base font-extrabold text-white xl:text-lg">
                          {row.delegation.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-display text-xl font-black tabular-nums text-[#F4C44E] xl:text-2xl">
                      {row.gold}
                    </td>
                    <td className="py-2.5 px-3 text-center font-display text-xl font-black tabular-nums text-[#DDE3E1] xl:text-2xl">
                      {row.silver}
                    </td>
                    <td className="py-2.5 px-3 text-center font-display text-xl font-black tabular-nums text-[#E5986E] xl:text-2xl">
                      {row.bronze}
                    </td>
                    <td className="py-2.5 px-3 text-center font-display text-lg font-bold tabular-nums text-white xl:text-xl">
                      {row.totalMedals}
                    </td>
                    <td className="py-2.5 pl-3 pr-6 text-right font-display text-sm font-bold tabular-nums text-[#F7F4EC] xl:text-base">
                      ${row.prizeMxn.toLocaleString("es-MX")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Live Event + Next Up + Announcements */}
        <aside className="flex flex-col gap-5 lg:col-span-4">
          <div className="rounded-3xl border border-[#CE1126]/60 bg-[#CE1126]/20 p-6">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F7F4EC]">
              <Radio className="h-4 w-4 animate-pulse text-[#FF8A95]" />
              {liveEvent ? "En competencia ahora" : "Próximo en iniciar"}
            </div>
            {liveEvent || nextEvents[0] ? (
              <div className="mt-3">
                <p className="font-display text-2xl font-black text-white">
                  {(liveEvent ?? nextEvents[0]).title}
                </p>
                <p className="mt-1 text-sm text-[#F7F4EC]/85">
                  {(liveEvent ?? nextEvents[0]).subtitle}
                </p>
                <div className="mt-3 flex items-center gap-3 text-xs font-bold text-[#F4C44E]">
                  <span>{(liveEvent ?? nextEvents[0]).time}</span>
                  <span>·</span>
                  <span>{(liveEvent ?? nextEvents[0]).location}</span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#F7F4EC]/80">
                ¡Todas las pruebas concluidas!
              </p>
            )}
          </div>

          <div className="flex-1 rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-6">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-[#F7F4EC]/80">
              <Clock className="h-4 w-4 text-[#F4C44E]" />
              A continuación
            </h3>
            <div className="mt-4 space-y-3">
              {nextEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#F7F4EC]/10 bg-[#003B28]/70 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-white">
                      {ev.title}
                    </p>
                    <p className="truncate text-xs text-[#F7F4EC]/75">
                      {ev.location}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#F7F4EC] px-2.5 py-1 font-display text-sm font-black tabular-nums text-[#006847]">
                    {ev.time}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {latestAnnouncement && (
            <div className="rounded-3xl border border-[#F7F4EC]/20 bg-[#F7F4EC] p-5 text-[#161B18]">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#CE1126]">
                Aviso Oficial
              </p>
              <p className="mt-1 font-display text-base font-black text-[#006847]">
                {latestAnnouncement.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
                {latestAnnouncement.message}
              </p>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
