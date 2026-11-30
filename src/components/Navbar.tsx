"use client";

import Link from "next/link";
import { BookOpen, LogOut, Shield, Tv, User } from "lucide-react";
import type { AuthUser } from "./AuthModal";
import { MalinalcoEmblem, Mexico68TrackRule } from "./Mexico68Brand";

interface NavbarProps {
  user: AuthUser | null;
  onOpenAuth: (tab?: "participant" | "admin") => void;
  onLogout: () => void;
  lastUpdated?: string;
}

export function Navbar({
  user,
  onOpenAuth,
  onLogout,
  lastUpdated,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#DED6C5] bg-[#F7F4EC]/95 backdrop-blur-md">
      <Mexico68TrackRule color="crimson" />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
          <MalinalcoEmblem className="h-9 w-9 shrink-0 transition group-hover:scale-105 sm:h-10 sm:w-10" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-sm font-black tracking-tight text-[#006847] sm:text-lg">
                MALINALCO 2026
              </span>
              <span className="hidden shrink-0 items-center gap-1 rounded-full border border-[#006847]/20 bg-[#006847]/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#006847] sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#CE1126]" />
                En vivo
              </span>
            </div>
            <p className="truncate text-[11px] font-medium text-[#565F59] sm:text-xs">
              I Olimpiadas Familiares · Arias / Salazar
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {lastUpdated && (
            <span className="hidden text-[11px] font-medium text-[#565F59] lg:inline">
              Act.{" "}
              {new Date(lastUpdated).toLocaleTimeString("es-MX", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                timeZone: "America/Mexico_City",
              })}
            </span>
          )}

          <Link
            href="/como-funciona"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-white px-2 py-2 text-xs font-semibold text-[#161B18] transition hover:border-[#006847] hover:text-[#006847] sm:px-3"
            title="¿Cómo funciona? Guía completa de las Olimpiadas"
            aria-label="Cómo funciona"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-[#006847]" />
            <span className="hidden md:inline">¿Cómo funciona?</span>
          </Link>

          <Link
            href="/tv"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DED6C5] bg-white px-2 py-2 text-xs font-semibold text-[#161B18] transition hover:border-[#006847] hover:text-[#006847] sm:px-3"
            title="Vista de pantalla completa para TV/HDMI"
            aria-label="Modo TV"
          >
            <Tv className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Modo TV</span>
          </Link>

          <Link
            href="/admin"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition sm:px-3 ${
              user?.role === "admin"
                ? "border-[#006847] bg-[#006847] text-white hover:bg-[#005238]"
                : "border-[#DED6C5] bg-white text-[#161B18] hover:border-[#006847] hover:text-[#006847]"
            }`}
            title="Panel de Administración"
            aria-label="Panel de Administración"
          >
            <Shield className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Admin</span>
          </Link>

          {user ? (
            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[#DED6C5] bg-white py-1.5 pl-2 pr-1 sm:gap-1.5 sm:pl-3 sm:pr-1.5">
              <span className="flex items-center gap-1 text-xs font-bold text-[#161B18] sm:gap-1.5">
                {user.role === "admin" ? (
                  <Shield className="h-3.5 w-3.5 shrink-0 text-[#006847]" />
                ) : (
                  <User className="h-3.5 w-3.5 shrink-0 text-[#CE1126]" />
                )}
                <span className="max-w-[64px] truncate sm:max-w-[120px]">
                  {user.name}
                </span>
              </span>
              <button
                onClick={onLogout}
                className="shrink-0 rounded-lg p-1 text-[#565F59] transition hover:bg-[#F7F4EC] hover:text-[#161B18]"
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onOpenAuth("participant")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#006847] px-2.5 py-2 font-display text-xs font-bold text-white shadow-xs transition hover:bg-[#005238] sm:px-3.5 sm:text-sm"
            >
              <User className="h-4 w-4 shrink-0" />
              Entrar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
