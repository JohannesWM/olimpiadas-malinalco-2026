"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  GitBranch,
  HelpCircle,
  MapPin,
  Medal,
  Radio,
  ShieldCheck,
  Shuffle,
  Tv,
  UserPlus,
  Users,
} from "lucide-react";
import {
  DEFAULT_DELEGATIONS,
  DEFAULT_DISCIPLINES,
  DEFAULT_PARTICIPANT_NAMES,
  DEFAULT_SCHEDULE,
  DRAFT_RULES,
  ORGANIZATION_CHECKLIST,
} from "@/lib/constants";
import type {
  Discipline,
  DisciplineCategory,
  ScheduleDay,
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

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Regístrate solo con tu nombre",
    description:
      "Sin contraseñas ni trámites. Presiona «Entrar», elige tu nombre de la lista confirmada (o escribe el tuyo) y tu cuenta queda lista al instante.",
  },
  {
    step: "02",
    title: "Viernes 25 · El Draft Olímpico (18:00)",
    description:
      "Se sortean los capitanes y el orden serpiente para formar los equipos mixtos con todas las generaciones y repartir los paliacates.",
  },
  {
    step: "03",
    title: "Elige tu delegación y pruebas",
    description:
      "Desde tu panel personal selecciona tu delegación (con su nombre, bandera y paliacate) y apúntate a las pruebas que quieras. Competir es voluntario.",
  },
  {
    step: "04",
    title: "Sigue el Medallero en Vivo o en TV",
    description:
      "Durante todo el sábado 26 consulta horarios, cuadros de eliminación, calificaciones de los abuelos y el Medallero en vivo o en el Modo TV.",
  },
];

const QUICK_NAV = [
  { href: "#espiritu", label: "01 Espíritu" },
  { href: "#pasos", label: "02 Cómo participar" },
  { href: "#draft", label: "03 El Draft" },
  { href: "#programa-completo", label: "04 Programa completo" },
  { href: "#disciplinas-completas", label: "05 16 Disciplinas" },
  { href: "#premiacion", label: "06 Podio y Premios" },
  { href: "#seguridad", label: "07 Seguridad" },
  { href: "#faq", label: "08 Preguntas" },
];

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
    q: "¿Es obligatorio competir en todas las pruebas?",
    a: "No. Todos los familiares pertenecen a una delegación, pero competir es 100% voluntario. Tampoco hay límite de pruebas por persona y un equipo puede omitir cualquier disciplina.",
  },
  {
    q: "¿Cómo participan los niños y las distintas generaciones?",
    a: "En el Draft Olímpico se busca repartir idealmente a los niños entre distintos equipos y equilibrar edades y movilidad para que todas las generaciones disfruten y sumen.",
  },
  {
    q: "¿Cómo se calculan las medallas y premios en MXN?",
    a: "Cada podio otorga $100 MXN (Oro), $50 MXN (Plata) y $20 MXN (Bronce) por participante que compitió en esa prueba. En el Medallero general cada podio grupal cuenta una sola vez.",
  },
  {
    q: "¿Qué pasa si hay empate en el primer lugar del medallero?",
    a: "El orden oficial es por Oros, luego Platas y luego Bronces. Si persiste un empate total al final de la jornada, se declara campeonato compartido.",
  },
  {
    q: "¿Cómo funciona la vista de TV en Camper Club?",
    a: "La ruta /tv (botón «Modo TV» arriba) muestra un tablero de alto contraste en verde olímpico con rotación automática de medallero, programa en vivo, cuadros y avisos, pensado para proyectarse por HDMI.",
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
  const [dayFilter, setDayFilter] = useState<"all" | ScheduleDay>("all");
  const [discFilter, setDiscFilter] = useState<"all" | DisciplineCategory>("all");

  const filteredSchedule =
    dayFilter === "all"
      ? schedule
      : schedule.filter((item) => item.day === dayFilter);

  const scheduleGroups: {
    key: string;
    dayLabel: string;
    block: string;
    items: ScheduleItem[];
  }[] = [];
  for (const item of filteredSchedule) {
    const key = `${item.day}-${item.block}`;
    let group = scheduleGroups.find((g) => g.key === key);
    if (!group) {
      group = { key, dayLabel: item.dayLabel, block: item.block, items: [] };
      scheduleGroups.push(group);
    }
    group.items.push(item);
  }

  const filteredDisciplines =
    discFilter === "all"
      ? disciplines
      : disciplines.filter((d) => d.category === discFilter);

  const indCount = disciplines.filter((d) => d.category === "individual").length;
  const grpCount = disciplines.filter((d) => d.category === "grupal").length;

  return (
    <div className="space-y-8">
      {/* Quick Section Jump Bar */}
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
            01 / Espíritu Olímpico · Arias / Salazar
          </p>
          <h2 className="mt-1 font-display text-2xl font-black tracking-tight text-[#006847] sm:text-3xl">
            Una familia. {delegationCount} equipos.
          </h2>
          <p className="mt-1 text-sm text-[#565F59]">
            Deporte, ingenio y diversión para todas las generaciones en Camper Club, Malinalco (25–26 de diciembre de 2026).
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
              Todos pertenecen a una delegación desde el Viernes 25; competir en las pruebas es completamente voluntario.
            </p>
          </div>
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#CE1126]">
              {delegationCount}
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Delegaciones
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              Equipos mixtos con todas las edades. Cada delegación cuenta con nombre propio, bandera y paliacate de color.
            </p>
          </div>
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#006847]">
              {disciplines.length}
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Disciplinas
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              {indCount} pruebas individuales y {grpCount} grupales. Una disciplina a la vez para disfrutar juntos (salvo 2 partidos simultáneos de Pádel).
            </p>
          </div>
        </div>
      </section>

      {/* 02 / Cómo funciona paso a paso */}
      <section
        id="pasos"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EFEAD9] pb-4">
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              02 / Guía Rápida de la Plataforma
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              ¿Cómo funciona paso a paso?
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
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/60 p-4"
            >
              <div>
                <span className="inline-block font-display text-xl font-black tabular-nums text-[#CE1126]">
                  {item.step}
                </span>
                <h3 className="mt-1 font-display text-base font-extrabold text-[#006847]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#565F59]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 03 / El Draft Olímpico + Editorial Photo */}
      <section
        id="draft"
        className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs"
      >
        <div className="grid lg:grid-cols-12">
          <div className="p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Shuffle className="h-4 w-4 text-[#CE1126]" />
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
                03 / Viernes 25 · 18:00 · El Draft Olímpico
              </p>
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Elige a tu delegación: orden serpiente
            </h2>
            <p className="mt-1 text-xs text-[#565F59]">
              Los capitanes seleccionan en orden serpiente al resto de la familia. Cada equipo define su nombre, bandera y paliacate de color antes de inscribir representantes.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {DRAFT_RULES.map((rule) => (
                <div
                  key={rule.number}
                  className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/70 p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xs font-black text-[#CE1126]">
                      {rule.number}
                    </span>
                    <h3 className="font-display text-sm font-extrabold text-[#161B18]">
                      {rule.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
                    {rule.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative min-h-[240px] border-t border-[#DED6C5] bg-[#EFEAD9] lg:col-span-5 lg:border-l lg:border-t-0">
            <Image
              src="/images/malinalco-draft.jpg"
              alt="Paliacates mexicanos de colores y fichas de madera para el Draft Olímpico en Malinalco"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#003B28]/90 via-[#003B28]/55 to-transparent p-4 text-white">
              <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#F7F4EC]">
                Programa del Viernes 25
              </p>
              <p className="mt-0.5 text-xs text-[#F7F4EC]/90">
                18:00 Capitanes · 18:10 Sorteo serpiente · 18:45 Nombre y paliacate · 19:00 Inscripciones · 19:30 Cuadros
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 04 / Programa Completo (Todos los eventos con horario y ubicación) */}
      <section
        id="programa-completo"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EFEAD9] pb-4">
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              04 / Programa Completo · Viernes 25 y Sábado 26
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Todos los eventos y horarios
            </h2>
            <p className="mt-1 text-xs text-[#565F59]">
              Horarios estimados sujetos al ritmo real de las competencias · 08:30 Inauguración con pebetero por la Yaya hasta la Cena y Fiesta Familiar.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#DED6C5] bg-[#F7F4EC] p-1 text-xs font-bold">
            {[
              { id: "all", label: "Todos" },
              { id: "viernes-25", label: "Viernes 25" },
              { id: "sabado-26", label: "Sábado 26" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDayFilter(opt.id as "all" | ScheduleDay)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  dayFilter === opt.id
                    ? "bg-[#006847] text-white shadow-xs"
                    : "text-[#565F59] hover:text-[#161B18]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {scheduleGroups.map((group) => (
            <div
              key={group.key}
              className="overflow-hidden rounded-xl border border-[#DED6C5]"
            >
              <div className="flex items-center justify-between border-b border-[#DED6C5] bg-[#F7F4EC] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-[#CE1126]" />
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#CE1126]">
                    {group.dayLabel}
                  </span>
                  <span className="text-[#DED6C5]">·</span>
                  <h3 className="font-display text-xs font-extrabold text-[#006847] sm:text-sm">
                    {group.block}
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-[#565F59]">
                  {group.items.length} evento{group.items.length > 1 ? "s" : ""}
                </span>
              </div>

              <div className="divide-y divide-[#EFEAD9] bg-white">
                {group.items.map((item) => {
                  const badge = STATUS_BADGE[item.status];
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                        item.status === "live" ? "bg-[#CE1126]/5" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DED6C5] bg-[#F7F4EC] px-2 py-1 font-display text-xs font-extrabold tabular-nums text-[#161B18]">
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
            </div>
          ))}
        </div>
      </section>

      {/* 05 / Las 16 Disciplinas Oficiales (Reglas, duración y desempates) */}
      <section
        id="disciplinas-completas"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EFEAD9] pb-4">
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              05 / Reglamento de Pruebas
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Las {disciplines.length} Disciplinas Oficiales
            </h2>
            <p className="mt-1 text-xs text-[#565F59]">
              {indCount} pruebas individuales y {grpCount} grupales · Reglas exactas, cupo por equipo, tiempos estimados y criterios de desempate.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#DED6C5] bg-[#F7F4EC] p-1 text-xs font-bold">
              {[
                { id: "all", label: `Todas (${disciplines.length})` },
                { id: "individual", label: `Individuales (${indCount})` },
                { id: "grupal", label: `Grupales (${grpCount})` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDiscFilter(opt.id as "all" | DisciplineCategory)}
                  className={`rounded-lg px-3 py-1.5 transition ${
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
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    disc.category === "individual"
                      ? "bg-[#006847]/12 text-[#006847]"
                      : "bg-[#CE1126]/12 text-[#CE1126]"
                  }`}
                >
                  {disc.category}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-semibold text-[#565F59]">
                <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 border border-[#DED6C5]">
                  <Clock className="h-3 w-3 text-[#CE1126]" />
                  {disc.scheduledTime} ({disc.durationMinutes} min)
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 border border-[#DED6C5]">
                  <Users className="h-3 w-3 text-[#006847]" />
                  {disc.teamSizeLabel}
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#161B18]">
                {disc.rulesSummary}
              </p>
              <p className="mt-1.5 text-[11px] text-[#565F59]">
                <strong className="text-[#161B18]">Desempate:</strong> {disc.tiebreaker}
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

      {/* 06 / Camino al Podio, Jueces y Premiación + Medals Photo */}
      <div id="premiacion" className="scroll-mt-24 grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#006847]" />
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              06 / Torneos y Jueces
            </p>
          </div>
          <h2 className="mt-1 font-display text-xl font-black text-[#006847]">
            El camino al podio
          </h2>

          <div className="mt-4 rounded-xl bg-[#006847] p-4 text-center font-display text-sm font-extrabold tracking-wide text-white">
            11 inscritos → 8 cuartos → 4 semifinal → 2 final (o cuadro directo según equipos)
          </div>

          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#565F59]">
            <li>
              • <strong className="text-[#161B18]">Eliminación directa:</strong> Cruces por sorteo con partido por el bronce entre los perdedores de semifinales.
            </li>
            <li>
              • <strong className="text-[#161B18]">Clavados y Batalla de baile:</strong> Promedio de calificaciones (1–10) otorgadas por los abuelos; desempate por creatividad (clavados) o entretenimiento (baile).
            </li>
            <li>
              • <strong className="text-[#161B18]">Estimación (5 retos):</strong> Dulces en frasco, peso, distancia, 60 segundos y longitud de cuerda, sin celulares ni instrumentos. Desempate: reto extra.
            </li>
            <li>
              • <strong className="text-[#161B18]">Ingeniería naval:</strong> 10 min de construcción con materiales idénticos, 15 min de observación y desempate con papel menor sin peso.
            </li>
          </ul>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs lg:col-span-6">
          <div className="relative h-44 w-full overflow-hidden border-b border-[#DED6C5] bg-[#EFEAD9]">
            <Image
              src="/images/malinalco-medals.jpg"
              alt="Medallas de oro, plata y bronce con listones verde y rojo sobre piedra volcánica mexicana"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="p-6">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-[#A87917]" />
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
                07 / Premiación · Sábado 26 · 20:10
              </p>
            </div>
            <h2 className="mt-1 font-display text-xl font-black text-[#006847]">
              El Medallero Olímpico
            </h2>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-[#A87917]/30 bg-[#FDF7E7] p-3">
                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase text-[#A87917]">
                  <MedalDot type="gold" /> Oro
                </div>
                <div className="mt-1 font-display text-xl font-black tabular-nums text-[#161B18]">
                  $100
                </div>
                <div className="text-[11px] font-medium text-[#565F59]">
                  MXN / persona
                </div>
              </div>
              <div className="rounded-xl border border-[#DED6C5] bg-[#F2F4F3] p-3">
                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase text-[#5F6E6A]">
                  <MedalDot type="silver" /> Plata
                </div>
                <div className="mt-1 font-display text-xl font-black tabular-nums text-[#161B18]">
                  $50
                </div>
                <div className="text-[11px] font-medium text-[#565F59]">
                  MXN / persona
                </div>
              </div>
              <div className="rounded-xl border border-[#A4522A]/30 bg-[#FBF2ED] p-3">
                <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase text-[#A4522A]">
                  <MedalDot type="bronze" /> Bronce
                </div>
                <div className="mt-1 font-display text-xl font-black tabular-nums text-[#161B18]">
                  $20
                </div>
                <div className="text-[11px] font-medium text-[#565F59]">
                  MXN / persona
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#565F59]">
              <strong className="text-[#161B18]">96 medallas base / $5,440 MXN.</strong> Solo quienes compiten reciben premio. En el medallero oficial cada podio grupal cuenta una vez, ordenado por Oros, Platas y Bronces. Empate total: campeonato compartido.
            </p>
          </div>
        </section>
      </div>

      {/* 08 / Organización y Seguridad */}
      <section
        id="seguridad"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#006847]" />
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              08 / Logística y Seguridad
            </p>
            <h2 className="font-display text-xl font-black text-[#006847]">
              Todo listo en Camper Club
            </h2>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ORGANIZATION_CHECKLIST.map((item) => (
            <div
              key={item.number}
              className="flex items-start gap-3 rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/60 p-4"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#006847]" />
              <div>
                <h3 className="font-display text-sm font-extrabold text-[#161B18]">
                  {item.number} · {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
                  {item.items}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 09 / Preguntas Frecuentes */}
      <section
        id="faq"
        className="scroll-mt-24 rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs"
      >
        <div className="flex items-start gap-2.5">
          <HelpCircle className="mt-1 h-5 w-5 shrink-0 text-[#CE1126]" />
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              09 / Dudas Comunes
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
