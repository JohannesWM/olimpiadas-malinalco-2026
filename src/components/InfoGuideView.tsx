"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Clock,
  GitBranch,
  HelpCircle,
  MapPin,
  Medal,
  Radio,
  Trophy,
  Tv,
  UserPlus,
  Users,
} from "lucide-react";
import {
  DEFAULT_DELEGATIONS,
  DEFAULT_DISCIPLINES,
  DEFAULT_PARTICIPANT_NAMES,
  DEFAULT_SCHEDULE,
  FOOTBALL_ALLIANCES,
  OFFICIAL_QUARTER_PAIRINGS,
  PARTICIPATION_MODES,
} from "@/lib/constants";
import type {
  Discipline,
  DisciplineCategory,
  ScheduleItem,
  ScheduleStatus,
} from "@/lib/types";
import { MedalDot, Mexico68TrackRule } from "./Mexico68Brand";

interface InfoGuideViewProps {
  schedule?: ScheduleItem[];
  disciplines?: Discipline[];
  participantCount?: number;
  delegationCount?: number;
  onOpenAuth?: () => void;
  onNavigateTab?: (tab: "medallero" | "programa" | "disciplinas" | "delegaciones") => void;
}

const QUICK_NAV = [
  { href: "#espiritu", label: "01 Resumen" },
  { href: "#participar", label: "02 Cómo participar" },
  { href: "#programa-completo", label: "03 Programa 10:00–19:30" },
  { href: "#disciplinas-completas", label: "04 Las 16 Competencias" },
  { href: "#cuadros-oficiales", label: "05 Cuadros y Fútbol" },
  { href: "#clasificacion", label: "06 Puntuación" },
  { href: "#faq", label: "07 Preguntas" },
];

const CATEGORY_LABELS: Record<DisciplineCategory, string> = {
  individual: "Individual",
  equipo: "1 por equipo",
  "parejas-relevos": "Parejas / Relevos",
  abierta: "Abierta",
};

const STATUS_BADGE: Record<ScheduleStatus, { label: string; className: string }> = {
  live: {
    label: "EN VIVO",
    className: "bg-[#CE1126] text-white animate-pulse",
  },
  upcoming: {
    label: "Próximo",
    className: "bg-[#EFEAD9] text-[#565F59]",
  },
  completed: {
    label: "Completado",
    className: "bg-[#006847]/15 text-[#006847]",
  },
  delayed: {
    label: "Retrasado",
    className: "bg-[#FDF7E7] text-[#A87917] border border-[#A87917]/30",
  },
};

const FAQS = [
  {
    q: "¿Cómo se decide al equipo ganador?",
    a: "Cada medalla suma puntos para su equipo: Oro = 100 pts, Plata = 50 pts y Bronce = 20 pts. Gana el equipo con mayor puntuación total al cierre de la jornada.",
  },
  {
    q: "¿Cómo funcionan las pruebas en paralelo (Pádel + Bádminton)?",
    a: "De 17:30 a 19:00 se disputan Pádel y Bádminton al mismo tiempo (2 representantes por equipo en cada prueba). Sugerencia oficial: los familiares de mayor edad pueden participar en Bádminton mientras los más jóvenes juegan Pádel, según sus preferencias.",
  },
  {
    q: "¿Cómo funcionan los equipos combinados de Fútbol?",
    a: "Se forman 4 combinados de dos equipos: AZUL (T1+T6), ROJO (T3+T8), VERDE (T2+T5) y AMARILLO (T4+T7). Cada combinado elige 7 jugadores para partidos 7 contra 7 de dos tiempos de 7 minutos.",
  },
  {
    q: "¿Cómo se califica el Dance Battle?",
    a: "Participación abierta con 2 minutos por baile. La IA juzga de 1 a 10 en cuatro criterios: ritmo, creatividad, técnica y espectáculo (desempate por espectáculo).",
  },
  {
    q: "¿Cómo funciona la vista de TV?",
    a: "El botón «Modo TV» abre /tv: un tablero en verde olímpico con rotación automática de la clasificación por puntos, programa en vivo, cuadros, calificaciones IA y avisos oficiales.",
  },
];

export function InfoGuideView({
  schedule = DEFAULT_SCHEDULE,
  disciplines = DEFAULT_DISCIPLINES,
  participantCount = DEFAULT_PARTICIPANT_NAMES.length,
  delegationCount = DEFAULT_DELEGATIONS.length,
  onOpenAuth,
  onNavigateTab,
}: InfoGuideViewProps) {
  const [discFilter, setDiscFilter] = useState<"all" | DisciplineCategory>("all");

  const filteredDisciplines =
    discFilter === "all"
      ? disciplines
      : disciplines.filter((d) => d.category === discFilter);

  const labelFor = (id: string) =>
    id.replace("team-", "Team ");

  return (
    <div className="space-y-8">
      {/* Quick Jump Nav */}
      <nav
        aria-label="Índice de la guía"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-[#DED6C5] bg-white p-2.5 shadow-xs"
      >
        {QUICK_NAV.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2.5 py-1.5 font-display text-xs font-bold text-[#006847] transition hover:border-[#006847] hover:bg-[#006847] hover:text-white"
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* 01 / Espíritu Olímpico */}
      <section
        id="espiritu"
        className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs"
      >
        <div className="border-b border-[#DED6C5] bg-[#F7F4EC] px-6 py-4">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
            01 / Malinalco · 26 Dic 2026
          </p>
          <h2 className="mt-1 font-display text-2xl font-black tracking-tight text-[#006847] sm:text-3xl">
            16 competencias / {delegationCount} equipos / Una gran familia
          </h2>
          <p className="mt-1 text-sm text-[#565F59]">
            Jornada única de 10:00 a 19:30. Cada equipo nombra a su capitán y suma puntos en cada podio.
          </p>
        </div>

        <div className="grid divide-y divide-[#DED6C5] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#006847]">
              {participantCount}
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Familiares
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              Distribuidos en 8 equipos (cuatro equipos de 7 personas y cuatro de 8 personas).
            </p>
          </div>
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#CE1126]">
              {delegationCount}
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Equipos
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              Teams 1 al 8 ya conformados con color propio. Cada uno nombra a su capitán.
            </p>
          </div>
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#006847]">
              {disciplines.length}
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Competencias
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              Desde Piedra, papel o tijera hasta Fútbol 7 vs 7, Pádel, Bádminton y Dance Battle juzgado por IA.
            </p>
          </div>
        </div>
      </section>

      {/* 02 / Cómo Participar */}
      <section
        id="participar"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EFEAD9] pb-4">
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              02 / Modalidades Oficiales
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Cómo participar
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#006847] px-3.5 py-2 font-display text-xs font-bold text-white transition hover:bg-[#005238]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Entrar con tu nombre
              </button>
            )}
            <Link
              href="/tv"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3.5 py-2 font-display text-xs font-bold text-[#161B18] transition hover:border-[#006847] hover:text-[#006847]"
            >
              <Tv className="h-3.5 w-3.5 text-[#006847]" />
              Abrir Modo TV
            </Link>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PARTICIPATION_MODES.map((m, idx) => (
            <div
              key={m.title}
              className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/60 p-4"
            >
              <span className="font-display text-xs font-black text-[#CE1126]">
                0{idx + 1}
              </span>
              <h3 className="mt-1 font-display text-base font-black text-[#006847]">
                {m.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#565F59]">
                {m.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 03 / Programa Oficial (10:00–19:30) */}
      <section
        id="programa-completo"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EFEAD9] pb-4">
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              03 / Programa Oficial · 26 Dic 2026
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Agenda completa (10:00–19:30)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 text-xs font-bold text-[#006847]">
            <Calendar className="h-3.5 w-3.5 text-[#CE1126]" />
            17 bloques en el día
          </span>
        </div>

        <div className="mt-4 divide-y divide-[#EFEAD9] overflow-hidden rounded-xl border border-[#DED6C5]">
          {schedule.map((item) => {
            const badge = STATUS_BADGE[item.status];
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                  item.status === "live"
                    ? "bg-[#CE1126]/5"
                    : item.block === "Descanso" || item.block === "Clausura"
                    ? "bg-[#FDF7E7]/60"
                    : "bg-white"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2.5 py-1 font-display text-xs font-extrabold tabular-nums text-[#161B18]">
                    <Clock className="h-3 w-3 text-[#CE1126]" />
                    {item.time}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display text-sm font-bold text-[#161B18]">
                        {item.title}
                      </h4>
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${badge.className}`}
                      >
                        {item.status === "live" && (
                          <Radio className="h-2.5 w-2.5" />
                        )}
                        {badge.label}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="mt-0.5 text-xs text-[#565F59]">
                        {item.subtitle}
                      </p>
                    )}
                    {item.liveNote && (
                      <p className="mt-1 inline-block rounded border border-[#A87917]/30 bg-[#FDF7E7] px-2 py-0.5 text-[11px] font-semibold text-[#161B18]">
                        Nota: {item.liveNote}
                      </p>
                    )}
                  </div>
                </div>
                {item.location && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#565F59]">
                    <MapPin className="h-3.5 w-3.5 text-[#006847]" />
                    {item.location}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 04 / Las 16 Competencias Oficiales */}
      <section
        id="disciplinas-completas"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EFEAD9] pb-4">
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              04 / Reglamento Oficial
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Las {disciplines.length} competencias
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] p-1 text-xs font-bold">
              {[
                { id: "all", label: "Todas" },
                { id: "individual", label: "Individual" },
                { id: "equipo", label: "1 por equipo" },
                { id: "parejas-relevos", label: "Parejas / Relevos" },
                { id: "abierta", label: "Abierta" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDiscFilter(opt.id as "all" | DisciplineCategory)}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    discFilter === opt.id
                      ? "bg-[#006847] text-white shadow-xs"
                      : "text-[#565F59] hover:text-[#161B18]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab("disciplinas")}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C5] bg-white px-3 py-2 font-display text-xs font-bold text-[#006847] hover:border-[#006847]"
              >
                <Medal className="h-3.5 w-3.5" />
                Ver podios y cuadros
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 md:grid-cols-2">
          {filteredDisciplines.map((disc) => (
            <div
              key={disc.id}
              className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/50 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DED6C5] bg-white font-display text-xs font-black text-[#CE1126]">
                    {String(disc.number).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[#161B18]">
                      {disc.name}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#565F59]">
                      {disc.block}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#006847]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#006847]">
                  {CATEGORY_LABELS[disc.category]}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-semibold text-[#565F59]">
                <span className="inline-flex items-center gap-1 rounded border border-[#DED6C5] bg-white px-2 py-0.5">
                  <Clock className="h-3 w-3 text-[#CE1126]" />
                  {disc.scheduledTime}
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-[#DED6C5] bg-white px-2 py-0.5">
                  <Users className="h-3 w-3 text-[#006847]" />
                  {disc.teamSizeLabel}
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#161B18]">
                {disc.rulesSummary}
              </p>
              {disc.notes && (
                <p className="mt-1.5 rounded-lg border border-[#A87917]/30 bg-[#FDF7E7] px-2.5 py-1 text-[11px] font-medium text-[#161B18]">
                  {disc.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 05 / Cuadros Oficiales y Fútbol 7 vs 7 */}
      <section
        id="cuadros-oficiales"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-[#006847]" />
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
            05 / Cruces Oficiales
          </p>
        </div>
        <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
          Cuadros de eliminación y Fútbol 7 vs 7
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {(
            [
              { id: "piedra-papel-tijera", name: "Piedra, papel o tijera (10:00–10:20)" },
              { id: "lanzacostales", name: "Lanzacostales (11:15–11:55)" },
              { id: "padel", name: "Pádel · en paralelo (17:30–19:00)" },
              { id: "badminton", name: "Bádminton · en paralelo (17:30–19:00)" },
            ] as const
          ).map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/60 p-4"
            >
              <h3 className="font-display text-sm font-black text-[#006847]">
                {b.name}
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {OFFICIAL_QUARTER_PAIRINGS[b.id].map(([a, c], idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#DED6C5] bg-white px-2.5 py-1.5 font-semibold text-[#161B18]"
                  >
                    <span className="mr-1 font-bold text-[#CE1126]">C{idx + 1}:</span>
                    {labelFor(a)} vs {labelFor(c)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-[#006847]/30 bg-[#006847]/5 p-4">
          <h3 className="font-display text-sm font-black text-[#006847]">
            ⚽ Torneo de Fútbol (7 contra 7 · 2 tiempos de 7 minutos · 16:00–17:30)
          </h3>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {FOOTBALL_ALLIANCES.map((a) => (
              <div
                key={a.id}
                className="rounded-lg border border-[#DED6C5] bg-white p-3 text-xs"
              >
                <div className="flex items-center gap-2 font-display font-black text-[#161B18]">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: a.color }}
                  />
                  {a.name}
                </div>
                <p className="mt-1 font-semibold text-[#565F59]">{a.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-[#565F59]">
            <strong className="text-[#161B18]">Semifinal 1 (16:00):</strong> AZUL vs ROJO ·{" "}
            <strong className="text-[#161B18]">Semifinal 2 (16:20):</strong> VERDE vs AMARILLO ·{" "}
            <strong className="text-[#161B18]">Bronce (16:40)</strong> ·{" "}
            <strong className="text-[#161B18]">Final (17:00)</strong>.
          </p>
        </div>
      </section>

      {/* 06 / Clasificación por Puntos */}
      <section
        id="clasificacion"
        className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs"
      >
        <div className="grid lg:grid-cols-12">
          <div className="p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#A87917]" />
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
                06 / Clasificación Oficial · 19:30 Premiación
              </p>
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Gana el equipo con mayor puntuación total
            </h2>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[#A87917]/35 bg-[#FDF7E7] p-4">
                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase text-[#A87917]">
                  <MedalDot type="gold" /> Oro
                </div>
                <div className="mt-1 font-display text-2xl font-black tabular-nums text-[#161B18]">
                  100 pts
                </div>
              </div>
              <div className="rounded-xl border border-[#DED6C5] bg-[#F2F4F3] p-4">
                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase text-[#5F6E6A]">
                  <MedalDot type="silver" /> Plata
                </div>
                <div className="mt-1 font-display text-2xl font-black tabular-nums text-[#161B18]">
                  50 pts
                </div>
              </div>
              <div className="rounded-xl border border-[#A4522A]/35 bg-[#FBF2ED] p-4">
                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase text-[#A4522A]">
                  <MedalDot type="bronze" /> Bronce
                </div>
                <div className="mt-1 font-display text-2xl font-black tabular-nums text-[#161B18]">
                  20 pts
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#565F59]">
              En pruebas con equipos combinados (Fútbol), ambos equipos del combinado reciben los puntos correspondientes al podio alcanzado. Desempate en la tabla general: mayor número de Oros, luego Platas y luego Bronces.
            </p>
          </div>
          <div className="relative min-h-[200px] border-t border-[#DED6C5] bg-[#EFEAD9] lg:col-span-5 lg:border-l lg:border-t-0">
            <Image
              src="/images/malinalco-medals.jpg"
              alt="Medallas de oro, plata y bronce sobre piedra volcánica mexicana"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* 07 / Preguntas Frecuentes */}
      <section
        id="faq"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex items-start gap-2.5">
          <HelpCircle className="mt-1 h-5 w-5 shrink-0 text-[#CE1126]" />
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              07 / Dudas Comunes
            </p>
            <h2 className="font-display text-xl font-black text-[#006847]">
              Preguntas frecuentes de la familia
            </h2>
          </div>
        </div>
        <div className="mt-4 divide-y divide-[#EFEAD9]">
          {FAQS.map((faq) => (
            <div key={faq.q} className="py-3.5 first:pt-1 last:pb-1">
              <h3 className="font-display text-sm font-extrabold text-[#161B18]">
                {faq.q}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Mexico68TrackRule color="green" />
    </div>
  );
}
