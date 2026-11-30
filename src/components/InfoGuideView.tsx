"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Coins,
  GitBranch,
  HelpCircle,
  Medal,
  ShieldCheck,
  Shuffle,
  Tv,
  UserPlus,
} from "lucide-react";
import { DRAFT_RULES, ORGANIZATION_CHECKLIST } from "@/lib/constants";
import { MedalDot, Mexico68TrackRule } from "./Mexico68Brand";

interface InfoGuideViewProps {
  onOpenAuth?: () => void;
  onNavigateTab?: (tab: "medallero" | "programa" | "disciplinas" | "delegaciones") => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Regístrate solo con tu nombre",
    description:
      "Sin contraseñas ni trámites. Presiona «Entrar», escribe tu nombre (y si eres adulto o niño) y tu cuenta queda lista al instante en tu celular.",
  },
  {
    step: "02",
    title: "Viernes 25 · El Draft Olímpico (18:00)",
    description:
      "Se sortean 11 capitanes y el orden serpiente para elegir a los 46 familiares restantes: 9 equipos de 5 personas y 2 equipos de 6.",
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

const SCHEDULE_BLOCKS = [
  {
    roman: "I",
    title: "Atletismo y Habilidad",
    time: "09:00 – 10:45",
    events: "Carrera 3 km · 100 m · Salto de longitud · Aviones de papel · Piedra, papel o tijera · Estimación",
  },
  {
    roman: "II",
    title: "Deportes",
    time: "11:00 – 14:20",
    events: "Fútbol 4 vs. 4 (torneo 2 h) · Escalada · Dardos · Comida y descanso (70 min)",
  },
  {
    roman: "III",
    title: "Competencias Acuáticas",
    time: "15:30 – 16:35",
    events: "Natación (6 largos) · Relevos (3 personas) · Clavados (jueces abuelos) · Ingeniería naval",
  },
  {
    roman: "IV",
    title: "Recta Final y Premiación",
    time: "17:05 – 20:55",
    events: "Pádel (2 canchas) · Ping pong · Batalla de baile · Clausura 20:10 · Cena y fiesta familiar",
  },
];

const FAQS = [
  {
    q: "¿Es obligatorio competir en todas las pruebas?",
    a: "No. Todos los familiares pertenecen a una de las 11 delegaciones, pero competir es 100% voluntario. Tampoco hay límite de pruebas por persona y un equipo puede omitir cualquier disciplina.",
  },
  {
    q: "¿Cómo participan los 8 niños y las distintas generaciones?",
    a: "En el Draft Olímpico se busca repartir idealmente a los 8 niños en 8 equipos distintos y equilibrar edades y movilidad para que todas las generaciones disfruten y sumen.",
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
    a: "La ruta /tv (botón «Modo TV» arriba) muestra un tablero de alto contraste en verde olímpico pensado para proyectarse por HDMI en la televisión durante todo el sábado.",
  },
];

export function InfoGuideView({ onOpenAuth, onNavigateTab }: InfoGuideViewProps) {
  return (
    <div className="space-y-8">
      {/* 01 / Espíritu Olímpico */}
      <section className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs">
        <div className="border-b border-[#DED6C5] bg-[#F7F4EC] px-6 py-4">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
            01 / Espíritu Olímpico · Arias / Salazar
          </p>
          <h2 className="mt-1 font-display text-2xl font-black tracking-tight text-[#006847] sm:text-3xl">
            Una familia. Once equipos.
          </h2>
          <p className="mt-1 text-sm text-[#565F59]">
            Deporte, ingenio y diversión para todas las generaciones en Camper Club, Malinalco (25–26 de diciembre de 2026).
          </p>
        </div>

        <div className="grid divide-y divide-[#DED6C5] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#006847]">
              57
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Familiares
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              49 adultos + 8 niños. Todos pertenecen a una delegación desde el Viernes 25; competir en pruebas es voluntario.
            </p>
          </div>
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#CE1126]">
              11
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Delegaciones
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              9 equipos de 5 integrantes y 2 equipos de 6. Cada uno con nombre propio, bandera y paliacate de color.
            </p>
          </div>
          <div className="p-6">
            <div className="font-display text-5xl font-black tracking-tight tabular-nums text-[#006847]">
              16
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-wide text-[#161B18]">
              Disciplinas
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#565F59]">
              9 pruebas individuales y 7 grupales. Una disciplina a la vez para disfrutar juntos (salvo 2 partidos simultáneos de Pádel).
            </p>
          </div>
        </div>
      </section>

      {/* 02 / Cómo funciona paso a paso */}
      <section className="rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs">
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
                Crear cuenta ahora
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
      <section className="overflow-hidden rounded-2xl border border-[#DED6C5] bg-white shadow-xs">
        <div className="grid lg:grid-cols-12">
          <div className="p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Shuffle className="h-4 w-4 text-[#CE1126]" />
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
                03 / Viernes 25 · 18:00 · El Draft Olímpico
              </p>
            </div>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              Elige a tu delegación: 9 × 5 + 2 × 6
            </h2>
            <p className="mt-1 text-xs text-[#565F59]">
              11 capitanes seleccionan en orden serpiente a 46 familiares. Cada equipo define su nombre, bandera y paliacate de color antes de inscribir representantes.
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

      {/* 04 / Sábado 26: Programa y Disciplinas */}
      <section className="rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EFEAD9] pb-4">
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              04 / Sábado 26 · Camper Club
            </p>
            <h2 className="mt-1 font-display text-2xl font-black text-[#006847]">
              La jornada olímpica en cuatro bloques
            </h2>
            <p className="mt-1 text-xs text-[#565F59]">
              08:30 Inauguración con desfile, juramento, encendido del pebetero por la Yaya y foto familiar.
            </p>
          </div>

          {onNavigateTab && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab("programa")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 font-display text-xs font-bold text-[#006847] transition hover:border-[#006847]"
              >
                <Calendar className="h-3.5 w-3.5" />
                Ver horarios
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("disciplinas")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-[#F7F4EC] px-3 py-1.5 font-display text-xs font-bold text-[#006847] transition hover:border-[#006847]"
              >
                <Medal className="h-3.5 w-3.5" />
                Ver las 16 disciplinas
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCHEDULE_BLOCKS.map((b) => (
            <div
              key={b.roman}
              className="rounded-xl border border-[#DED6C5] bg-[#F7F4EC]/50 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-black uppercase tracking-wider text-[#CE1126]">
                  Bloque {b.roman}
                </span>
                <span className="font-display text-xs font-bold tabular-nums text-[#565F59]">
                  {b.time}
                </span>
              </div>
              <h3 className="mt-1 font-display text-sm font-extrabold text-[#006847]">
                {b.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#565F59]">
                {b.events}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 05 / Camino al Podio, Jueces y Premiación + Medals Photo */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#006847]" />
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              05 / Torneos y Jueces
            </p>
          </div>
          <h2 className="mt-1 font-display text-xl font-black text-[#006847]">
            El camino al podio
          </h2>

          <div className="mt-4 rounded-xl bg-[#006847] p-4 text-center font-display text-sm font-extrabold tracking-wide text-white">
            11 inscritos → 8 cuartos → 4 semifinal → 2 final
          </div>

          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#565F59]">
            <li>
              • <strong className="text-[#161B18]">Eliminación directa:</strong> 3 preliminares y 5 pases directos por sorteo. Partido por el bronce entre perdedores de semifinales.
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
                06 / Premiación · Sábado 26 · 20:10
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

      {/* 07 / Organización y Seguridad */}
      <section className="rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#006847]" />
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              07 / Logística y Seguridad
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

      {/* 08 / Preguntas Frecuentes */}
      <section className="rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs">
        <div className="flex items-start gap-2.5">
          <HelpCircle className="mt-1 h-5 w-5 shrink-0 text-[#CE1126]" />
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#CE1126]">
              08 / Dudas Comunes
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
