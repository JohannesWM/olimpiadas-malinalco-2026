"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Calendar,
  Clock,
  Crown,
  GitBranch,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import { computeJudgeRankings, resolveBracketSide } from "@/lib/standings";
import type { PublicOlympicsState } from "@/lib/types";
import { MalinalcoEmblem, MedalDot, Mexico68TrackRule } from "./Mexico68Brand";

const SLIDES = [
  { id: "medallero", label: "1. Clasificación" },
  { id: "programa", label: "2. Programa" },
  { id: "cuadros", label: "3. Cuadros y Equipos" },
  { id: "destacados", label: "4. Destacados y Avisos" },
] as const;

const ROUND_SHORT: Record<string, string> = {
  prelim: "Prelim",
  quarter: "Cuartos",
  semi: "Semi",
  bronze: "Bronce",
  final: "Final",
};

export function TvBoard({
  initialState,
}: {
  initialState: PublicOlympicsState;
}) {
  const [state, setState] = useState<PublicOlympicsState>(initialState);
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  useEffect(() => {
    if (!autoRotate) return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDES.length);
    }, 15000);
    return () => clearInterval(id);
  }, [autoRotate]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable
    }
  }

  const liveEvent = state.schedule.find((s) => s.status === "live");
  const nextEvents = state.schedule.filter((s) => s.status === "upcoming");
  const spotlight = liveEvent ?? nextEvents[0] ?? state.schedule[0];
  const latestAnnouncement = state.announcements[0];
  const activeSlide = SLIDES[slideIdx].id;

  const disciplineMap = new Map(state.disciplines.map((d) => [d.id, d]));

  const danceRank = computeJudgeRankings(
    "dance-battle",
    state.delegations,
    state.judgeScores
  );
  const podiumTop3 = state.standings.filter((s) => s.points > 0).slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-[#003B28] text-[#F7F4EC]">
      <Mexico68TrackRule color="crimson" />

      {/* Top TV Broadcast Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F7F4EC]/15 px-5 py-3 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <MalinalcoEmblem variant="light" className="h-10 w-10 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-black tracking-tight text-white lg:text-2xl">
              OLIMPIADAS FAMILIARES ·{" "}
              <span className="text-[#F4C44E]">MALINALCO 2026</span>
            </h1>
            <p className="truncate text-[11px] font-bold uppercase tracking-[0.16em] text-[#F7F4EC]/75">
              26 Dic 2026 · 16 Competencias · {state.delegations.length} Equipos · Oro 100 · Plata 50 · Bronce 20 pts
            </p>
          </div>
        </div>

        {/* Slide Switcher + Broadcast Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#F7F4EC]/15 bg-[#00291B] p-1">
            {SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                className={`rounded-lg px-2.5 py-1.5 font-display text-xs font-bold transition ${
                  slideIdx === idx
                    ? "bg-[#F7F4EC] text-[#003B28] shadow-xs"
                    : "text-[#F7F4EC]/75 hover:text-white"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F7F4EC]/20 bg-[#005238] px-2.5 py-2 text-xs font-bold text-[#F7F4EC] hover:bg-[#006847]"
            title={autoRotate ? "Pausar rotación automática" : "Activar rotación cada 15s"}
          >
            {autoRotate ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[#F4C44E]" />
                <span className="hidden xl:inline">Auto 15s</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-300" />
                <span className="hidden xl:inline">Pausado</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F7F4EC]/20 bg-[#005238] px-2.5 py-2 text-xs font-bold text-[#F7F4EC] hover:bg-[#006847]"
            title="Pantalla completa"
            aria-label="Pantalla completa"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F7F4EC]/25 bg-[#006847] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white tabular-nums">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#CE1126]" />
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
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </Link>
        </div>
      </header>

      {/* Main Broadcast Stage */}
      <main className="flex-1 p-5 lg:p-7">
        {/* SLIDE 0: CLASIFICACIÓN POR PUNTOS */}
        {activeSlide === "medallero" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F7F4EC]/15 px-6 py-3.5">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-5 w-5 text-[#F4C44E]" />
                  <h2 className="font-display text-lg font-black uppercase tracking-wide text-white lg:text-xl">
                    Clasificación Oficial
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#F7F4EC]/80">
                  Pruebas: {state.summary.completedDisciplines}/{state.summary.totalDisciplines} · Total puntos:{" "}
                  {state.summary.totalPointsAwarded.toLocaleString("es-MX")} pts
                </span>
              </div>

              {podiumTop3.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5 border-b border-[#F7F4EC]/15 bg-[#00291B]/50 px-6 py-3">
                  {podiumTop3.map((row, idx) => (
                    <div
                      key={row.delegation.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#F7F4EC]/15 bg-[#003B28]/80 px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <MedalDot
                          type={idx === 0 ? "gold" : idx === 1 ? "silver" : "bronze"}
                          size="md"
                        />
                        <span className="truncate font-display text-sm font-extrabold text-white">
                          {row.delegation.flagEmoji} {row.delegation.name}
                        </span>
                      </div>
                      <span className="shrink-0 font-display text-xs font-black tabular-nums text-[#F4C44E]">
                        {row.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex-1 overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-[#F7F4EC]/15 text-xs font-bold uppercase tracking-wider text-[#F7F4EC]/75">
                      <th className="w-16 py-3 pl-6 pr-2">#</th>
                      <th className="py-3 px-3">Equipo</th>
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
                      <th className="py-3 pl-3 pr-6 text-right text-[#F4C44E]">
                        PTS
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F7F4EC]/10">
                    {state.standings.map((row) => (
                      <tr
                        key={row.delegation.id}
                        className={
                          row.rank === 1 && row.points > 0
                            ? "bg-[#A87917]/20"
                            : ""
                        }
                      >
                        <td className="py-3 pl-6 pr-2 font-display text-xl font-black tabular-nums text-white">
                          {row.rank}
                          {row.isTied && row.points > 0 ? "=" : ""}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                              style={{ backgroundColor: row.delegation.color }}
                            />
                            <span className="text-xl">{row.delegation.flagEmoji}</span>
                            <span className="font-display text-lg font-extrabold text-white xl:text-xl">
                              {row.delegation.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-display text-2xl font-black tabular-nums text-[#F4C44E]">
                          {row.gold}
                        </td>
                        <td className="py-3 px-3 text-center font-display text-2xl font-black tabular-nums text-[#DDE3E1]">
                          {row.silver}
                        </td>
                        <td className="py-3 px-3 text-center font-display text-2xl font-black tabular-nums text-[#E5986E]">
                          {row.bronze}
                        </td>
                        <td className="py-3 px-3 text-center font-display text-xl font-bold tabular-nums text-white">
                          {row.totalMedals}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right font-display text-xl font-black tabular-nums text-[#F4C44E]">
                          {row.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <aside className="flex flex-col gap-5 lg:col-span-4">
              <div className="rounded-3xl border border-[#CE1126]/60 bg-[#CE1126]/20 p-5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F7F4EC]">
                  <Radio className="h-4 w-4 animate-pulse text-[#FF8A95]" />
                  {liveEvent ? "En competencia ahora" : "Próximo en iniciar"}
                </div>
                {spotlight ? (
                  <div className="mt-2.5">
                    <p className="font-display text-2xl font-black text-white">
                      {spotlight.title}
                    </p>
                    {spotlight.subtitle && (
                      <p className="mt-1 text-sm text-[#F7F4EC]/85">
                        {spotlight.subtitle}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-[#F4C44E]">
                      <span>{spotlight.time}</span>
                      {spotlight.location && (
                        <>
                          <span>·</span>
                          <span>{spotlight.location}</span>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[#F7F4EC]/80">
                    ¡Todas las competencias concluidas!
                  </p>
                )}
              </div>

              <div className="flex-1 rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wider text-[#F7F4EC]/80">
                  <Clock className="h-4 w-4 text-[#F4C44E]" />
                  A continuación
                </h3>
                <div className="mt-3.5 space-y-2.5">
                  {nextEvents.slice(0, 4).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#F7F4EC]/10 bg-[#003B28]/70 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-white">
                          {ev.title}
                        </p>
                        <p className="truncate text-xs text-[#F7F4EC]/75">
                          {ev.location}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-[#F7F4EC] px-2.5 py-1 font-display text-xs font-black tabular-nums text-[#006847]">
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
          </div>
        )}

        {/* SLIDE 1: PROGRAMA COMPLETO */}
        {activeSlide === "programa" && (
          <div className="space-y-5">
            {spotlight && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#CE1126]/60 bg-[#CE1126]/20 p-5">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#CE1126] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
                    <Radio className="h-3.5 w-3.5 animate-pulse" />
                    {liveEvent ? "En Vivo Ahora" : "Próximo Evento"}
                  </span>
                  <h2 className="pt-1 font-display text-3xl font-black text-white">
                    {spotlight.title}
                  </h2>
                  {spotlight.subtitle && (
                    <p className="text-sm text-[#F7F4EC]/85">{spotlight.subtitle}</p>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-display text-3xl font-black tabular-nums text-[#F4C44E]">
                    {spotlight.time}
                  </div>
                  <div className="mt-1 flex items-center justify-end gap-1.5 text-sm font-bold text-[#F7F4EC]">
                    <MapPin className="h-4 w-4 text-[#F4C44E]" />
                    {spotlight.location || "Malinalco"}
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-lg font-black uppercase tracking-wider text-white">
                  <Calendar className="h-5 w-5 text-[#F4C44E]" />
                  Programa Completo (10:00–19:30)
                </h3>
                <span className="text-xs font-semibold text-[#F7F4EC]/75">
                  Malinalco · 26 Dic 2026
                </span>
              </div>
              <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                {state.schedule.map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                      ev.status === "live"
                        ? "border-[#CE1126] bg-[#CE1126]/20"
                        : ev.status === "completed"
                        ? "border-[#F7F4EC]/10 bg-[#003B28]/45 opacity-65"
                        : "border-[#F7F4EC]/15 bg-[#003B28]/80"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs font-black text-[#F4C44E] tabular-nums">
                          {ev.time}
                        </span>
                        {ev.status === "live" && (
                          <span className="rounded bg-[#CE1126] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                            LIVE
                          </span>
                        )}
                        {ev.status === "completed" && (
                          <span className="rounded bg-[#006847] px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-200">
                            Hecho
                          </span>
                        )}
                      </div>
                      <p className="truncate font-display text-sm font-extrabold text-white">
                        {ev.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 2: CUADROS, JUECES IA Y EQUIPOS */}
        {activeSlide === "cuadros" && (
          <div className="space-y-5">
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {state.brackets.map((br) => {
                const disc = disciplineMap.get(br.disciplineId);
                return (
                  <div
                    key={br.disciplineId}
                    className="rounded-2xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-4"
                  >
                    <h3 className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-white">
                      <GitBranch className="h-4 w-4 text-[#F4C44E]" />
                      {disc?.name ?? br.disciplineId}
                    </h3>
                    <div className="mt-2.5 space-y-1.5">
                      {br.matches.slice(0, 6).map((m) => {
                        const sideA = resolveBracketSide(
                          m.delegationAId,
                          state.delegations
                        );
                        const sideB = resolveBracketSide(
                          m.delegationBId,
                          state.delegations
                        );
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#F7F4EC]/15 bg-[#003B28]/80 px-2.5 py-1.5 text-xs"
                          >
                            <span className="text-[10px] font-bold uppercase text-[#F4C44E]">
                              {ROUND_SHORT[m.round]}
                              {m.scheduledTime ? ` ${m.scheduledTime}` : ""}
                            </span>
                            <div className="flex items-center gap-1.5 font-bold">
                              <span
                                className={
                                  m.winnerId && m.winnerId === m.delegationAId
                                    ? "text-[#F4C44E]"
                                    : "text-white"
                                }
                              >
                                {sideA ? `${sideA.flagEmoji} ${sideA.shortName}` : "TBD"}
                              </span>
                              <span className="font-mono text-[#F7F4EC]/70">
                                {m.scoreA || "-"}:{m.scoreB || "-"}
                              </span>
                              <span
                                className={
                                  m.winnerId && m.winnerId === m.delegationBId
                                    ? "text-[#F4C44E]"
                                    : "text-white"
                                }
                              >
                                {sideB ? `${sideB.flagEmoji} ${sideB.shortName}` : "TBD"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {danceRank.length > 0 && (
                <div className="rounded-2xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-4">
                  <h3 className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-white">
                    <Star className="h-4 w-4 text-[#F4C44E]" />
                    Dance Battle · Jueces IA
                  </h3>
                  <div className="mt-2.5 space-y-1.5">
                    {danceRank.slice(0, 5).map((r) => (
                      <div
                        key={r.delegation.id}
                        className="flex items-center justify-between rounded-lg border border-[#F7F4EC]/15 bg-[#003B28]/80 px-3 py-1.5 text-xs"
                      >
                        <span className="font-bold text-white">
                          #{r.rank} {r.delegation.flagEmoji} {r.delegation.name}
                        </span>
                        <span className="font-mono font-black text-[#F4C44E]">
                          {r.averageTotal.toFixed(2)} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-white">
                  <Users className="h-4 w-4 text-[#F4C44E]" />
                  Los {state.delegations.length} Equipos ({state.summary.totalParticipants} familiares)
                </h3>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {state.standings.map((row) => (
                  <div
                    key={row.delegation.id}
                    className="rounded-xl border border-[#F7F4EC]/15 bg-[#003B28]/85 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-display text-sm font-extrabold text-white">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: row.delegation.color }}
                        />
                        {row.delegation.flagEmoji} {row.delegation.name}
                      </span>
                      <span className="font-display text-xs font-black text-[#F4C44E]">
                        {row.points} pts
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#F7F4EC]/75">
                      <span className="flex items-center gap-1 truncate">
                        <Crown className="h-3 w-3 text-[#F4C44E]" />
                        {row.delegation.captainName}
                      </span>
                      <span>
                        {row.memberCount}/{row.delegation.capacity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 3: DESTACADOS Y AVISOS */}
        {activeSlide === "destacados" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-6 lg:col-span-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-black uppercase tracking-wide text-white">
                <Trophy className="h-5 w-5 text-[#F4C44E]" />
                Medallistas Individuales
              </h2>
              {state.participantStandings.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-[#F7F4EC]/15 bg-[#003B28]/70 p-8 text-center">
                  <p className="font-display text-lg font-extrabold text-[#F4C44E]">
                    {state.summary.totalParticipants} familiares listos para competir
                  </p>
                  <p className="mt-1 text-sm text-[#F7F4EC]/75">
                    Los medallistas individuales aparecerán aquí conforme avancen las finales.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {state.participantStandings.slice(0, 10).map((p, idx) => (
                    <div
                      key={p.participantId}
                      className="flex items-center justify-between rounded-2xl border border-[#F7F4EC]/15 bg-[#003B28]/80 px-4 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-display text-base font-black text-[#F4C44E] tabular-nums">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-extrabold text-white">
                            {p.name}
                          </p>
                          <p className="truncate text-xs text-[#F7F4EC]/70">
                            {p.delegationName}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 text-xs font-bold tabular-nums">
                        {p.gold > 0 && (
                          <span className="inline-flex items-center gap-1 text-[#F4C44E]">
                            <MedalDot type="gold" /> {p.gold}
                          </span>
                        )}
                        {p.silver > 0 && (
                          <span className="inline-flex items-center gap-1 text-[#DDE3E1]">
                            <MedalDot type="silver" /> {p.silver}
                          </span>
                        )}
                        {p.bronze > 0 && (
                          <span className="inline-flex items-center gap-1 text-[#E5986E]">
                            <MedalDot type="bronze" /> {p.bronze}
                          </span>
                        )}
                        <span className="rounded-lg bg-[#006847] px-2.5 py-1 text-white">
                          {p.points} pts
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-[#F7F4EC]/15 bg-[#005238]/75 p-6 lg:col-span-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-black uppercase tracking-wide text-white">
                <Bell className="h-5 w-5 text-[#F4C44E]" />
                Avisos Oficiales en Vivo
              </h2>
              <div className="mt-4 space-y-3">
                {state.announcements.slice(0, 5).map((ann) => (
                  <div
                    key={ann.id}
                    className={`rounded-2xl border p-4 ${
                      ann.priority === "urgent"
                        ? "border-[#CE1126] bg-[#CE1126]/25 text-white"
                        : ann.priority === "highlight"
                        ? "border-[#F7F4EC]/25 bg-[#F7F4EC] text-[#161B18]"
                        : "border-[#F7F4EC]/15 bg-[#003B28]/80 text-[#F7F4EC]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3
                        className={`font-display text-base font-black ${
                          ann.priority === "highlight" ? "text-[#006847]" : ""
                        }`}
                      >
                        {ann.title}
                      </h3>
                      <span className="text-[11px] font-semibold opacity-75">
                        {ann.author} ·{" "}
                        {new Date(ann.createdAt).toLocaleTimeString("es-MX", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "America/Mexico_City",
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">
                      {ann.message}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Bottom Broadcast Ticker */}
      <footer className="bg-[#00291B] text-[#F7F4EC]">
        <Mexico68TrackRule color="crimson" />
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 text-xs lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="shrink-0 rounded bg-[#CE1126] px-2 py-0.5 font-display text-[10px] font-black uppercase tracking-wider text-white">
              En Vivo
            </span>
            <p className="truncate font-semibold text-[#F7F4EC]">
              {state.liveHeadline}
            </p>
          </div>
          <div className="shrink-0 font-display text-[11px] font-bold tracking-wider text-[#F4C44E] tabular-nums">
            {state.summary.totalParticipants} FAMILIARES · {state.summary.totalDelegations} EQUIPOS ·{" "}
            {state.summary.completedDisciplines}/{state.summary.totalDisciplines} PRUEBAS ·{" "}
            {state.summary.totalPointsAwarded.toLocaleString("es-MX")} PTS
          </div>
        </div>
      </footer>
    </div>
  );
}
