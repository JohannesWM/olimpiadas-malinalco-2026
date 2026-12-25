"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  Bell,
  BookOpen,
  Calendar,
  Clock,
  Flag,
  MapPin,
  Medal,
  Radio,
  Sparkles,
  Trophy,
  UserPlus,
} from "lucide-react";
import type { Participant, PublicOlympicsState } from "@/lib/types";
import { AuthModal, type AuthUser } from "./AuthModal";
import { DelegationsView } from "./DelegationsView";
import { DisciplinesView } from "./DisciplinesView";
import { InfoGuideView } from "./InfoGuideView";
import { MedalTable } from "./MedalTable";
import { Mexico68TrackRule } from "./Mexico68Brand";
import { Navbar } from "./Navbar";
import { ParticipantDashboard } from "./ParticipantDashboard";
import { ScheduleView } from "./ScheduleView";

type TabId =
  | "medallero"
  | "programa"
  | "disciplinas"
  | "delegaciones"
  | "como-funciona"
  | "avisos";

interface OlympicsAppProps {
  initialState: PublicOlympicsState;
  initialUser: AuthUser | null;
  initialParticipant: Participant | null;
}

export function OlympicsApp({
  initialState,
  initialUser,
  initialParticipant,
}: OlympicsAppProps) {
  const [state, setState] = useState<PublicOlympicsState>(initialState);
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [participant, setParticipant] = useState<Participant | null>(
    initialParticipant
  );
  const [activeTab, setActiveTab] = useState<TabId>("medallero");
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"participant" | "admin">("participant");

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) return;
      const next: PublicOlympicsState = await res.json();
      setState(next);
      if (user?.role === "participant") {
        const updatedSelf =
          next.participants.find((p) => p.id === user.userId) ?? null;
        setParticipant(updatedSelf);
        if (!updatedSelf) {
          setUser(null);
        } else if (updatedSelf.name !== user.name) {
          setUser({ ...user, name: updatedSelf.name });
        }
      }
    } catch {
      // Ignore transient network failures during polling
    }
  }, [user]);

  useEffect(() => {
    const interval = setInterval(() => {
      void refreshState();
    }, 5000);
    return () => clearInterval(interval);
  }, [refreshState]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setParticipant(null);
  }

  const liveItems = state.schedule.filter((s) => s.status === "live");
  const nextUpcoming = state.schedule.find((s) => s.status === "upcoming");
  const spotlight = liveItems[0] ?? nextUpcoming ?? state.schedule[0];

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "medallero", label: "Clasificación", icon: <Trophy className="h-4 w-4" /> },
    { id: "programa", label: "Programa", icon: <Calendar className="h-4 w-4" /> },
    {
      id: "disciplinas",
      label: `${state.disciplines.length} Competencias`,
      icon: <Medal className="h-4 w-4" />,
    },
    {
      id: "delegaciones",
      label: `${state.delegations.length} Equipos`,
      icon: <Flag className="h-4 w-4" />,
    },
    { id: "como-funciona", label: "¿Cómo funciona?", icon: <BookOpen className="h-4 w-4" /> },
    {
      id: "avisos",
      label: "Avisos",
      icon: <Bell className="h-4 w-4" />,
      badge: state.announcements.length,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EC] text-[#161B18]">
      <Navbar
        user={user}
        onOpenAuth={(tab = "participant") => {
          setAuthTab(tab);
          setAuthOpen(true);
        }}
        onLogout={handleLogout}
        lastUpdated={state.updatedAt}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {/* Authentic Malinalco 2026 Editorial Poster Hero */}
        <section className="overflow-hidden rounded-3xl border border-[#DED6C5] bg-white shadow-xs">
          <div className="grid lg:grid-cols-12">
            {/* Left Editorial Column */}
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
                    Olimpiadas Familiares · 26 Dic 2026 · 10:00–19:30
                  </span>
                </div>

                <div>
                  <h1 className="font-display text-4xl font-black tracking-tight text-[#006847] sm:text-5xl lg:text-6xl">
                    Malinalco 2026
                  </h1>
                  <p className="mt-1.5 font-display text-sm font-extrabold uppercase tracking-[0.16em] text-[#161B18] sm:text-base">
                    {state.disciplines.length} competencias{" "}
                    <span className="mx-1.5 text-[#CE1126]">/</span>
                    {state.delegations.length} equipos{" "}
                    <span className="mx-1.5 text-[#CE1126]">/</span>
                    <span className="font-semibold normal-case tracking-normal text-[#565F59]">
                      Una gran familia.
                    </span>
                  </p>
                </div>

                <p className="max-w-2xl border-l-2 border-[#CE1126] pl-3.5 text-sm leading-relaxed text-[#565F59] sm:text-base">
                  {state.liveHeadline}
                </p>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  {!user && (
                    <button
                      onClick={() => {
                        setAuthTab("participant");
                        setAuthOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#006847] px-4 py-2.5 font-display text-sm font-bold text-white shadow-xs transition hover:bg-[#005238]"
                    >
                      <UserPlus className="h-4 w-4 shrink-0" />
                      Entrar con tu nombre
                    </button>
                  )}
                  <button
                    onClick={() => setActiveTab("como-funciona")}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-4 py-2.5 font-display text-sm font-bold text-[#006847] transition hover:border-[#006847]"
                  >
                    <BookOpen className="h-4 w-4 shrink-0" />
                    ¿Cómo funciona?
                  </button>
                  <button
                    onClick={() => setActiveTab("programa")}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#DED6C5] bg-white px-4 py-2.5 font-display text-sm font-bold text-[#161B18] transition hover:border-[#006847] hover:text-[#006847]"
                  >
                    <Calendar className="h-4 w-4 shrink-0" />
                    Ver programa
                  </button>
                </div>
              </div>

              {/* Editorial 4-Column Metric Bar */}
              <div className="mt-6 grid grid-cols-4 divide-x divide-[#DED6C5] rounded-2xl border border-[#DED6C5] bg-[#F7F4EC]/75 py-3 text-center">
                <div className="px-1.5">
                  <div className="font-display text-lg font-black tabular-nums text-[#006847] sm:text-xl">
                    {state.summary.totalParticipants}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#565F59]">
                    Familiares
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="font-display text-lg font-black tabular-nums text-[#CE1126] sm:text-xl">
                    {state.summary.totalDelegations}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#565F59]">
                    Equipos
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="font-display text-lg font-black tabular-nums text-[#161B18] sm:text-xl">
                    {state.summary.completedDisciplines}/{state.summary.totalDisciplines}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#565F59]">
                    Pruebas
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="font-display text-lg font-black tabular-nums text-[#006847] sm:text-xl">
                    {state.summary.totalPointsAwarded.toLocaleString("es-MX")}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#565F59]">
                    Puntos
                  </div>
                </div>
              </div>
            </div>

            {/* Right Framed Photography + Live Event Spotlight */}
            <div className="flex flex-col border-t border-[#DED6C5] bg-[#F7F4EC] lg:col-span-5 lg:border-l lg:border-t-0">
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#DED6C5] bg-[#EFEAD9]">
                <Image
                  src="/images/malinalco-hero.jpg"
                  alt="Vista editorial de Malinalco, México entre montañas volcánicas y vegetación"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                  priority
                />
              </div>

              <div
                className={`flex-1 p-5 sm:p-6 ${
                  spotlight?.status === "live"
                    ? "bg-[#003B28] text-white"
                    : "bg-[#006847] text-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
                      spotlight?.status === "live"
                        ? "bg-[#CE1126] text-white animate-pulse"
                        : "bg-[#F7F4EC] text-[#006847]"
                    }`}
                  >
                    {spotlight?.status === "live" ? (
                      <>
                        <Radio className="h-3.5 w-3.5 shrink-0" /> En vivo ahora
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 shrink-0" /> Siguiente evento
                      </>
                    )}
                  </span>
                  {spotlight && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-[#F7F4EC]/90 tabular-nums">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      {spotlight.dayLabel} · {spotlight.time}
                    </span>
                  )}
                </div>

                {spotlight && (
                  <div className="mt-3">
                    <h2 className="font-display text-xl font-black text-white">
                      {spotlight.title}
                    </h2>
                    {spotlight.subtitle && (
                      <p className="mt-1 text-xs leading-relaxed text-[#F7F4EC]/85">
                        {spotlight.subtitle}
                      </p>
                    )}
                    {spotlight.location && (
                      <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#F7F4EC]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E8A825]" />
                        {spotlight.location}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          <Mexico68TrackRule color="crimson" />
        </section>

        {/* Signed-in Participant Self-Service Card */}
        {user?.role === "participant" && participant && (
          <ParticipantDashboard
            participant={participant}
            delegations={state.delegations}
            disciplines={state.disciplines}
            onUpdated={refreshState}
          />
        )}

        {/* Navigation Tabs */}
        <nav
          className="flex gap-1.5 overflow-x-auto rounded-2xl border border-[#DED6C5] bg-white p-1.5 shadow-xs"
          aria-label="Secciones principales"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 font-display text-xs font-bold transition sm:text-sm ${
                  active
                    ? "bg-[#006847] text-white shadow-xs"
                    : "text-[#565F59] hover:bg-[#F7F4EC] hover:text-[#161B18]"
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#CE1126]/12 text-[#CE1126]"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab Content */}
        <section>
          {activeTab === "medallero" && (
            <MedalTable
              standings={state.standings}
              participantStandings={state.participantStandings}
              disciplines={state.disciplines}
            />
          )}

          {activeTab === "programa" && (
            <ScheduleView schedule={state.schedule} />
          )}

          {activeTab === "disciplinas" && (
            <DisciplinesView
              disciplines={state.disciplines}
              delegations={state.delegations}
              medalAwards={state.medalAwards}
              brackets={state.brackets}
              judgeScores={state.judgeScores}
            />
          )}

          {activeTab === "delegaciones" && (
            <DelegationsView
              delegations={state.delegations}
              participants={state.participants}
              standings={state.standings}
            />
          )}

          {activeTab === "como-funciona" && (
            <InfoGuideView
              schedule={state.schedule}
              disciplines={state.disciplines}
              participantCount={state.summary.totalParticipants}
              delegationCount={state.summary.totalDelegations}
              onOpenAuth={
                !user
                  ? () => {
                      setAuthTab("participant");
                      setAuthOpen(true);
                    }
                  : undefined
              }
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === "avisos" && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-black text-[#006847]">
                Avisos en Vivo del Comité Organizador
              </h2>
              {state.announcements.length === 0 ? (
                <div className="rounded-2xl border border-[#DED6C5] bg-white p-8 text-center text-sm text-[#565F59]">
                  No hay avisos recientes.
                </div>
              ) : (
                <div className="space-y-3">
                  {state.announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className={`rounded-2xl border p-5 shadow-xs ${
                        ann.priority === "urgent"
                          ? "border-[#CE1126]/40 bg-[#CE1126]/5"
                          : ann.priority === "highlight"
                          ? "border-[#006847]/35 bg-white"
                          : "border-[#DED6C5] bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-base font-extrabold text-[#161B18]">
                          {ann.title}
                        </h3>
                        <span className="text-xs text-[#565F59]">
                          {ann.author} ·{" "}
                          {new Date(ann.createdAt).toLocaleString("es-MX", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "America/Mexico_City",
                          })}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#565F59]">
                        {ann.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="mt-10 bg-[#006847] text-[#F7F4EC]">
        <Mexico68TrackRule color="crimson" />
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-7 text-center text-xs sm:flex-row sm:px-6 sm:text-left">
          <p className="font-display text-sm font-black tracking-tight">
            ARIAS / SALAZAR · “Que gane la familia.”
          </p>
          <p className="text-[#F7F4EC]/80">
            Malinalco 2026 · 26 Diciembre · 10:00–19:30
          </p>
        </div>
      </footer>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        delegations={state.delegations}
        participants={state.participants}
        defaultTab={authTab}
        onAuthenticated={(newUser, newParticipant) => {
          setUser(newUser);
          setParticipant(newParticipant);
          void refreshState();
        }}
      />
    </div>
  );
}
