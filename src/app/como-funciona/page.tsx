import Link from "next/link";
import { ArrowLeft, Shield, Tv } from "lucide-react";
import { InfoGuideView } from "@/components/InfoGuideView";
import { MalinalcoEmblem, Mexico68TrackRule } from "@/components/Mexico68Brand";
import { getPublicOlympicsState } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ComoFuncionaPage() {
  const state = await getPublicOlympicsState();
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EC] text-[#161B18]">
      <header className="sticky top-0 z-40 border-b border-[#DED6C5] bg-[#F7F4EC]/95 backdrop-blur-md">
        <Mexico68TrackRule color="crimson" />
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
            <MalinalcoEmblem className="h-9 w-9 shrink-0 transition group-hover:scale-105 sm:h-10 sm:w-10" />
            <div className="min-w-0">
              <span className="block truncate font-display text-sm font-black tracking-tight text-[#006847] sm:text-lg">
                MALINALCO 2026
              </span>
              <p className="truncate text-[11px] font-medium text-[#565F59] sm:text-xs">
                Guía Oficial · 26 Dic 2026
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#006847] px-2.5 py-2 font-display text-xs font-bold text-white transition hover:bg-[#005238] sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Volver</span>
              <span className="hidden sm:inline">Clasificación en vivo</span>
            </Link>
            <Link
              href="/tv"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-white px-2.5 py-2 text-xs font-semibold text-[#161B18] transition hover:border-[#006847] hover:text-[#006847]"
              aria-label="Modo TV"
              title="Modo TV"
            >
              <Tv className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Modo TV</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-white px-2.5 py-2 text-xs font-semibold text-[#161B18] transition hover:border-[#006847] hover:text-[#006847]"
              aria-label="Panel de Administración"
              title="Panel de Administración"
            >
              <Shield className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        <div className="rounded-2xl border border-[#DED6C5] bg-white p-6 shadow-xs sm:p-8">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-[#CE1126]">
            Manual Oficial · Malinalco · 26 Dic 2026 (10:00–19:30)
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-black tracking-tight text-[#006847] sm:text-4xl">
            ¿Cómo funcionan las Olimpiadas Familiares?
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#565F59]">
            16 competencias, 8 equipos y una gran familia. Consulta el programa oficial, reglas exactas, cuadros de eliminación, combinados de Fútbol 7 vs 7 y el sistema de puntuación (Oro 100 · Plata 50 · Bronce 20 pts).
          </p>
        </div>

        <InfoGuideView
          schedule={state.schedule}
          disciplines={state.disciplines}
          participantCount={state.summary.totalParticipants}
          delegationCount={state.summary.totalDelegations}
        />
      </main>

      <footer className="mt-10 bg-[#006847] text-[#F7F4EC]">
        <Mexico68TrackRule color="crimson" />
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-7 text-center text-xs sm:flex-row sm:px-6 sm:text-left">
          <p className="font-display text-sm font-black tracking-tight">
            OLIMPIADAS FAMILIARES · “Una gran familia.”
          </p>
          <p className="text-[#F7F4EC]/80">
            Malinalco 2026 · 26 Diciembre · 10:00–19:30
          </p>
        </div>
      </footer>
    </div>
  );
}
